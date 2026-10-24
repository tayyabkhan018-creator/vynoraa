const { getPool } = require('../config/db');

/**
 * Generate a unique Pakistani simulated transaction reference ID
 * Example: TXN-JC-261024-84920
 */
function generateReferenceId(method = 'JazzCash') {
  const prefix = method.toLowerCase().includes('jazz')
    ? 'JC'
    : method.toLowerCase().includes('easy')
    ? 'EP'
    : 'IB';
  const now = new Date();
  const dateStr = now.toISOString().slice(2, 10).replace(/-/g, '');
  const randomStr = Math.floor(10000 + Math.random() * 90000);
  return `TXN-${prefix}-${dateStr}-${randomStr}`;
}

/**
 * Get all available subscription plans
 * GET /api/v1/subscriptions/plans
 */
exports.getSubscriptionPlans = async (req, res, next) => {
  const pool = getPool();
  try {
    const [plans] = await pool.query(
      `SELECT id, name, price_monthly, max_active_campaigns, perks_json, created_at
       FROM subscription_plans
       ORDER BY price_monthly ASC`
    );

    const formattedPlans = plans.map((p) => ({
      ...p,
      price_monthly: Number(p.price_monthly),
      perks: typeof p.perks_json === 'string' ? JSON.parse(p.perks_json) : p.perks_json,
    }));

    return res.status(200).json({
      status: 'success',
      data: { plans: formattedPlans },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get current business subscription & quota usage
 * GET /api/v1/subscriptions/current
 */
exports.getCurrentSubscription = async (req, res, next) => {
  const pool = getPool();
  try {
    const userId = req.user.id;

    // 1. Get business profile
    const [bizProfiles] = await pool.query(
      'SELECT id, company_name FROM business_profiles WHERE user_id = ?',
      [userId]
    );

    if (bizProfiles.length === 0) {
      return res.status(403).json({
        status: 'error',
        message: 'Business profile not found',
      });
    }

    const businessId = bizProfiles[0].id;

    // 2. Query active subscription
    const [subs] = await pool.query(
      `SELECT bs.id AS subscription_id, bs.status, bs.starts_at, bs.expires_at,
              sp.id AS plan_id, sp.name AS plan_name, sp.price_monthly,
              sp.max_active_campaigns, sp.perks_json
       FROM business_subscriptions bs
       JOIN subscription_plans sp ON bs.plan_id = sp.id
       WHERE bs.business_id = ? AND bs.status = 'active'
       ORDER BY bs.id DESC LIMIT 1`,
      [businessId]
    );

    // If no active subscription record found, default to Starter (Plan 1)
    let activePlan = null;
    if (subs.length > 0) {
      const s = subs[0];
      activePlan = {
        subscription_id: s.subscription_id,
        plan_id: s.plan_id,
        name: s.plan_name,
        price_monthly: Number(s.price_monthly),
        max_active_campaigns: s.max_active_campaigns,
        perks: typeof s.perks_json === 'string' ? JSON.parse(s.perks_json) : s.perks_json,
        status: s.status,
        starts_at: s.starts_at,
        expires_at: s.expires_at,
      };
    } else {
      const [starterPlans] = await pool.query(
        'SELECT * FROM subscription_plans WHERE name = "Starter" LIMIT 1'
      );
      const starter = starterPlans[0] || {
        id: 1,
        name: 'Starter',
        price_monthly: 0,
        max_active_campaigns: 2,
        perks_json: '["Up to 2 active campaigns", "Standard creator discovery"]',
      };
      activePlan = {
        subscription_id: null,
        plan_id: starter.id,
        name: starter.name,
        price_monthly: Number(starter.price_monthly),
        max_active_campaigns: starter.max_active_campaigns,
        perks:
          typeof starter.perks_json === 'string'
            ? JSON.parse(starter.perks_json)
            : starter.perks_json,
        status: 'active',
        starts_at: null,
        expires_at: null,
      };
    }

    // 3. Count active campaigns currently utilized
    const [campCount] = await pool.query(
      `SELECT COUNT(*) AS active_count
       FROM campaigns
       WHERE business_id = ? AND status IN ('published', 'in_progress')`,
      [businessId]
    );

    const activeCampaigns = campCount[0]?.active_count || 0;
    const remainingQuota = Math.max(0, activePlan.max_active_campaigns - activeCampaigns);

    return res.status(200).json({
      status: 'success',
      data: {
        subscription: activePlan,
        usage: {
          active_campaigns: activeCampaigns,
          max_allowed: activePlan.max_active_campaigns,
          remaining_quota: remainingQuota,
          quota_reached: activeCampaigns >= activePlan.max_active_campaigns,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Simulate Pakistani Payment Checkout (JazzCash, EasyPaisa, Bank Transfer)
 * Supports:
 *  1. 'subscription_fee': Upgrades business plan
 *  2. 'escrow_hold': Deposits/locks funds for a campaign/collaboration
 * POST /api/v1/payments/checkout/simulate
 */
exports.simulateCheckout = async (req, res, next) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const userId = req.user.id;
    const {
      type, // 'subscription_fee' | 'escrow_hold'
      plan_id,
      collaboration_id,
      payment_method = 'JazzCash', // 'JazzCash' | 'EasyPaisa' | 'Bank Transfer'
      account_number,
      otp_pin,
    } = req.body;

    if (!['subscription_fee', 'escrow_hold'].includes(type)) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: "Invalid transaction type. Must be 'subscription_fee' or 'escrow_hold'",
      });
    }

    // Basic mobile wallet format validation
    if (!account_number || account_number.trim().length < 10) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid 11-digit mobile wallet number (e.g. 03001234567)',
      });
    }

    await connection.beginTransaction();

    let amount = 0;
    let description = '';
    const referenceId = generateReferenceId(payment_method);

    // ==========================================
    // CASE A: Subscription Fee Payment
    // ==========================================
    if (type === 'subscription_fee') {
      if (!plan_id) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({
          status: 'error',
          message: 'plan_id is required for subscription upgrades',
        });
      }

      // Fetch plan details
      const [plans] = await connection.query(
        'SELECT id, name, price_monthly, max_active_campaigns FROM subscription_plans WHERE id = ?',
        [plan_id]
      );

      if (plans.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({
          status: 'error',
          message: 'Selected subscription plan not found',
        });
      }

      const plan = plans[0];
      amount = Number(plan.price_monthly);
      description = `Upgraded to ${plan.name} Tier (${plan.max_active_campaigns} active campaigns)`;

      // Get business profile
      const [biz] = await connection.query(
        'SELECT id FROM business_profiles WHERE user_id = ?',
        [userId]
      );

      if (biz.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(403).json({
          status: 'error',
          message: 'Only registered businesses can purchase subscriptions',
        });
      }

      const businessId = biz[0].id;

      // Deactivate any currently active subscriptions for this business
      await connection.query(
        "UPDATE business_subscriptions SET status = 'cancelled' WHERE business_id = ? AND status = 'active'",
        [businessId]
      );

      // Create new active business subscription (valid for 30 days)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await connection.query(
        `INSERT INTO business_subscriptions (business_id, plan_id, status, starts_at, expires_at)
         VALUES (?, ?, 'active', CURRENT_TIMESTAMP, ?)`,
        [businessId, plan.id, expiresAt]
      );

      // Log payment in ledger
      await connection.query(
        `INSERT INTO payments (
           user_id,
           collaboration_id,
           amount,
           type,
           status,
           payment_method,
           reference_id
         ) VALUES (?, NULL, ?, 'subscription_fee', 'successful', ?, ?)`,
        [userId, amount, payment_method, referenceId]
      );
    }

    // ==========================================
    // CASE B: Escrow Hold Payment
    // ==========================================
    if (type === 'escrow_hold') {
      if (!collaboration_id) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({
          status: 'error',
          message: 'collaboration_id is required for escrow deposits',
        });
      }

      // Fetch collaboration details
      const [collabs] = await connection.query(
        `SELECT col.id, col.agreed_rate, col.status, c.title as campaign_title
         FROM collaborations col
         JOIN campaigns c ON col.campaign_id = c.id
         WHERE col.id = ? FOR UPDATE`,
        [collaboration_id]
      );

      if (collabs.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({
          status: 'error',
          message: 'Collaboration not found',
        });
      }

      const collab = collabs[0];
      amount = Number(collab.agreed_rate);
      description = `Escrow Hold deposit for "${collab.campaign_title}"`;

      // Log escrow hold in payments ledger
      await connection.query(
        `INSERT INTO payments (
           user_id,
           collaboration_id,
           amount,
           type,
           status,
           payment_method,
           reference_id
         ) VALUES (?, ?, ?, 'escrow_hold', 'successful', ?, ?)`,
        [userId, collab.id, amount, payment_method, referenceId]
      );
    }

    await connection.commit();
    connection.release();

    return res.status(200).json({
      status: 'success',
      message: `Simulated payment of PKR ${amount.toLocaleString()} via ${payment_method} successful!`,
      data: {
        reference_id: referenceId,
        amount,
        type,
        payment_method,
        account_number: `*******${account_number.slice(-4)}`,
        status: 'successful',
        description,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    await connection.rollback();
    connection.release();
    next(err);
  }
};

/**
 * Get user payments & escrow transaction ledger
 * GET /api/v1/payments/history
 */
exports.getPaymentLedger = async (req, res, next) => {
  const pool = getPool();
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let sql = '';
    let params = [];

    if (role === 'admin') {
      // Superadmin sees all platform transactions
      sql = `
        SELECT p.*, u.email as user_email, u.role as user_role,
               col.campaign_id, c.title as campaign_title,
               bp.company_name, ip.full_name as influencer_name
        FROM payments p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN collaborations col ON p.collaboration_id = col.id
        LEFT JOIN campaigns c ON col.campaign_id = c.id
        LEFT JOIN business_profiles bp ON c.business_id = bp.id
        LEFT JOIN influencer_profiles ip ON col.influencer_id = ip.id
        ORDER BY p.created_at DESC
        LIMIT 100
      `;
    } else if (role === 'business') {
      // Business sees their subscription fees and their collaboration escrow holds/releases
      sql = `
        SELECT p.*, col.campaign_id, c.title as campaign_title, ip.full_name as influencer_name
        FROM payments p
        LEFT JOIN collaborations col ON p.collaboration_id = col.id
        LEFT JOIN campaigns c ON col.campaign_id = c.id
        LEFT JOIN influencer_profiles ip ON col.influencer_id = ip.id
        WHERE p.user_id = ?
           OR col.business_id = (SELECT id FROM business_profiles WHERE user_id = ?)
        ORDER BY p.created_at DESC
        LIMIT 100
      `;
      params = [userId, userId];
    } else {
      // Influencer sees payouts and releases associated with their collaborations
      sql = `
        SELECT p.*, col.campaign_id, c.title as campaign_title, bp.company_name
        FROM payments p
        JOIN collaborations col ON p.collaboration_id = col.id
        JOIN campaigns c ON col.campaign_id = c.id
        JOIN business_profiles bp ON c.business_id = bp.id
        WHERE col.influencer_id = (SELECT id FROM influencer_profiles WHERE user_id = ?)
          AND p.type IN ('escrow_release', 'escrow_hold')
        ORDER BY p.created_at DESC
        LIMIT 100
      `;
      params = [userId];
    }

    const [transactions] = await pool.query(sql, params);

    return res.status(200).json({
      status: 'success',
      data: {
        transactions: transactions.map((t) => ({
          ...t,
          amount: Number(t.amount),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get aggregate escrow & wallet summary
 * GET /api/v1/payments/escrow/summary
 */
exports.getEscrowSummary = async (req, res, next) => {
  const pool = getPool();
  try {
    const userId = req.user.id;
    const role = req.user.role;

    if (role === 'business') {
      const [biz] = await pool.query(
        'SELECT id FROM business_profiles WHERE user_id = ?',
        [userId]
      );
      if (biz.length === 0) {
        return res.status(403).json({ status: 'error', message: 'Business not found' });
      }
      const businessId = biz[0].id;

      // Active locked escrow: sum of agreed_rate for collaborations in progress or submitted
      const [activeEscrow] = await pool.query(
        `SELECT COALESCE(SUM(agreed_rate), 0) AS total_locked, COUNT(*) AS count_locked
         FROM collaborations
         WHERE business_id = ? AND status IN ('in_progress', 'submitted', 'revision_requested')`,
        [businessId]
      );

      // Released escrow: completed collaborations
      const [releasedEscrow] = await pool.query(
        `SELECT COALESCE(SUM(agreed_rate), 0) AS total_released, COUNT(*) AS count_released
         FROM collaborations
         WHERE business_id = ? AND status = 'completed'`,
        [businessId]
      );

      // Subscription total paid
      const [subTotal] = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) AS total_subscriptions
         FROM payments
         WHERE user_id = ? AND type = 'subscription_fee' AND status = 'successful'`,
        [userId]
      );

      return res.status(200).json({
        status: 'success',
        data: {
          lockedInEscrow: Number(activeEscrow[0].total_locked),
          activeDealsCount: activeEscrow[0].count_locked,
          totalReleased: Number(releasedEscrow[0].total_released),
          completedDealsCount: releasedEscrow[0].count_released,
          totalSubscriptionPaid: Number(subTotal[0].total_subscriptions),
        },
      });
    } else if (role === 'influencer') {
      const [inf] = await pool.query(
        'SELECT id FROM influencer_profiles WHERE user_id = ?',
        [userId]
      );
      if (inf.length === 0) {
        return res.status(403).json({ status: 'error', message: 'Influencer not found' });
      }
      const influencerId = inf[0].id;

      // Pending in escrow (contracts running/in review)
      const [pending] = await pool.query(
        `SELECT COALESCE(SUM(agreed_rate), 0) AS pending_amount, COUNT(*) AS pending_count
         FROM collaborations
         WHERE influencer_id = ? AND status IN ('in_progress', 'submitted', 'revision_requested')`,
        [influencerId]
      );

      // Concluded payouts
      const [paid] = await pool.query(
        `SELECT COALESCE(SUM(agreed_rate), 0) AS earned_amount, COUNT(*) AS paid_count
         FROM collaborations
         WHERE influencer_id = ? AND status = 'completed'`,
        [influencerId]
      );

      return res.status(200).json({
        status: 'success',
        data: {
          pendingEscrow: Number(pending[0].pending_amount),
          pendingDealsCount: pending[0].pending_count,
          totalEarned: Number(paid[0].earned_amount),
          paidDealsCount: paid[0].paid_count,
        },
      });
    } else {
      // Superadmin platform summary
      const [platformEscrow] = await pool.query(
        `SELECT
           SUM(CASE WHEN type = 'escrow_hold' THEN amount ELSE 0 END) AS total_held,
           SUM(CASE WHEN type = 'escrow_release' THEN amount ELSE 0 END) AS total_released,
           SUM(CASE WHEN type = 'subscription_fee' THEN amount ELSE 0 END) AS total_subscription_revenue
         FROM payments WHERE status = 'successful'`
      );

      return res.status(200).json({
        status: 'success',
        data: {
          totalEscrowHeld: Number(platformEscrow[0]?.total_held || 0),
          totalEscrowReleased: Number(platformEscrow[0]?.total_released || 0),
          totalSubscriptionRevenue: Number(platformEscrow[0]?.total_subscription_revenue || 0),
        },
      });
    }
  } catch (err) {
    next(err);
  }
};
