const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const { passwordProblem } = require('../utils/password');
const { getPaymentAccounts } = require('../utils/paymentAccounts');

/**
 * Get aggregated platform statistics for Superadmin Command Center
 * GET /api/v1/admin/stats
 */
exports.getPlatformStats = async (req, res, next) => {
  try {
    const pool = getPool();

    // 1. User metrics
    const [[userCounts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        SUM(CASE WHEN role = 'business' THEN 1 ELSE 0 END) AS total_businesses,
        SUM(CASE WHEN role = 'influencer' THEN 1 ELSE 0 END) AS total_influencers,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users,
        SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_users
      FROM users
      WHERE role != 'admin'
    `);

    // 2. Campaign metrics
    const [[campaignCounts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_campaigns,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_campaigns,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_campaigns,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_campaigns,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_campaigns,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_campaigns,
        COALESCE(SUM(budget_per_influencer * required_influencers), 0) AS total_campaign_budget
      FROM campaigns
    `);

    // 3. Collaboration & Deliverables metrics
    const [[collabCounts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_collaborations,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_collabs,
        SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS submitted_collabs,
        SUM(CASE WHEN status = 'revision_requested' THEN 1 ELSE 0 END) AS revision_collabs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_collabs,
        COALESCE(SUM(agreed_rate), 0) AS total_contract_volume
      FROM collaborations
    `);

    // 4. Total deliverables
    const [[delivCounts]] = await pool.query(`
      SELECT COUNT(*) AS total_deliverables_submitted FROM deliverables
    `);

    // 5. Total messages
    const [[messageCounts]] = await pool.query(`
      SELECT COUNT(*) AS total_messages FROM messages
    `);

    // 6. Recent users (last 6)
    const [recentUsers] = await pool.query(`
      SELECT
        u.id,
        u.email,
        u.role,
        u.status,
        u.created_at,
        CASE
          WHEN u.role = 'business' THEN bp.company_name
          WHEN u.role = 'influencer' THEN ip.full_name
          ELSE 'Admin'
        END AS display_name,
        CASE
          WHEN u.role = 'business' THEN bp.city
          WHEN u.role = 'influencer' THEN ip.city
          ELSE 'Islamabad'
        END AS city
      FROM users u
      LEFT JOIN business_profiles bp ON bp.user_id = u.id
      LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
      WHERE u.role != 'admin'
      ORDER BY u.created_at DESC
      LIMIT 6
    `);

    // 7. Recent campaigns (last 5)
    const [recentCampaigns] = await pool.query(`
      SELECT
        c.id,
        c.title,
        c.category,
        c.target_platform,
        c.budget_per_influencer,
        c.required_influencers,
        c.accepted_influencers,
        c.status,
        c.created_at,
        bp.company_name
      FROM campaigns c
      JOIN business_profiles bp ON c.business_id = bp.id
      ORDER BY c.created_at DESC
      LIMIT 5
    `);

    // 8. Total audit logs count
    const [[auditCounts]] = await pool.query(`
      SELECT COUNT(*) as total_logs FROM admin_audit_logs
    `);

    // 9. Payments & Subscription revenue summary
    const [[paymentCounts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(CASE WHEN type = 'subscription_fee' AND status = 'successful' THEN amount ELSE 0 END), 0) AS subscription_revenue,
        COALESCE(SUM(CASE WHEN type = 'escrow_hold' AND status = 'successful' THEN amount ELSE 0 END), 0) AS escrow_held,
        COALESCE(SUM(CASE WHEN type = 'escrow_release' AND status = 'successful' THEN amount ELSE 0 END), 0) AS escrow_released
      FROM payments
    `);

    return res.status(200).json({
      status: 'success',
      data: {
        users: {
          total: Number(userCounts.total_users || 0),
          businesses: Number(userCounts.total_businesses || 0),
          influencers: Number(userCounts.total_influencers || 0),
          active: Number(userCounts.active_users || 0),
          suspended: Number(userCounts.suspended_users || 0),
        },
        campaigns: {
          total: Number(campaignCounts.total_campaigns || 0),
          published: Number(campaignCounts.published_campaigns || 0),
          in_progress: Number(campaignCounts.in_progress_campaigns || 0),
          completed: Number(campaignCounts.completed_campaigns || 0),
          draft: Number(campaignCounts.draft_campaigns || 0),
          cancelled: Number(campaignCounts.cancelled_campaigns || 0),
          total_budget: Number(campaignCounts.total_campaign_budget || 0),
        },
        collaborations: {
          total: Number(collabCounts.total_collaborations || 0),
          in_progress: Number(collabCounts.in_progress_collabs || 0),
          submitted: Number(collabCounts.submitted_collabs || 0),
          revision_requested: Number(collabCounts.revision_collabs || 0),
          completed: Number(collabCounts.completed_collabs || 0),
          total_volume: Number(collabCounts.total_contract_volume || 0),
        },
        deliverables: {
          total_submitted: Number(delivCounts.total_deliverables_submitted || 0),
        },
        messaging: {
          total_messages: Number(messageCounts.total_messages || 0),
        },
        auditLogs: {
          total_logs: Number(auditCounts.total_logs || 0),
        },
        payments: {
          total_transactions: Number(paymentCounts.total_transactions || 0),
          subscription_revenue: Number(paymentCounts.subscription_revenue || 0),
          escrow_held: Number(paymentCounts.escrow_held || 0),
          escrow_released: Number(paymentCounts.escrow_released || 0),
        },
        recentUsers,
        recentCampaigns,
      },
    });
  } catch (err) {
    next(err);
  }
};

const CONTRACT_DETAILS_SQL = `
  SELECT col.id, col.campaign_id, col.agreed_rate, col.status, col.due_date, col.created_at, col.completed_at,
         c.title AS campaign_title, c.target_platform, c.deliverable_summary,
         bp.user_id AS business_user_id, bp.company_name,
         ip.user_id AS influencer_user_id, ip.full_name AS influencer_name, ip.username AS influencer_handle,
         (SELECT COUNT(*) FROM deliverables d WHERE d.collaboration_id = col.id) AS proof_count
  FROM collaborations col
  JOIN campaigns c ON col.campaign_id = c.id
  JOIN business_profiles bp ON col.business_id = bp.id
  JOIN influencer_profiles ip ON col.influencer_id = ip.id
  ORDER BY col.created_at DESC, col.id DESC
`;

// Every registered business with its latest subscription
const BUSINESS_SUBSCRIPTIONS_SQL = `
  SELECT
    bp.id AS business_id,
    bp.company_name,
    bp.contact_person,
    bp.city,
    bp.category,
    u.id AS user_id,
    u.email,
    u.created_at AS registered_at,
    bs.id AS subscription_id,
    bs.status AS subscription_status,
    bs.starts_at,
    bs.expires_at,
    sp.name AS plan_name,
    sp.price_monthly,
    CASE
      WHEN bs.id IS NOT NULL AND bs.status = 'active' AND bs.expires_at > NOW() THEN 'active'
      WHEN bs.id IS NOT NULL AND bs.expires_at <= NOW() THEN 'expired'
      ELSE 'unpaid'
    END AS effective_status,
    (
      SELECT COALESCE(SUM(p.amount), 0)
      FROM payments p
      WHERE p.user_id = u.id AND p.type = 'subscription_fee' AND p.status = 'successful'
    ) AS total_subscription_paid,
    (
      SELECT COUNT(*)
      FROM payments p
      WHERE p.user_id = u.id AND p.type = 'subscription_fee' AND p.status = 'successful'
    ) AS payments_count
  FROM business_profiles bp
  JOIN users u ON bp.user_id = u.id
  LEFT JOIN business_subscriptions bs ON bs.id = (
    SELECT bs2.id
    FROM business_subscriptions bs2
    WHERE bs2.business_id = bp.id
    ORDER BY bs2.id DESC
    LIMIT 1
  )
  LEFT JOIN subscription_plans sp ON bs.plan_id = sp.id
  ORDER BY u.created_at DESC
`;

// Unfinished payments and real deposits (the ones with proof) stay, because they show whose money VYNORA holds
const DELETABLE_PAYMENTS =
  "status != 'pending' AND NOT (type = 'escrow_hold' AND status = 'successful' AND proof_screenshot_url IS NOT NULL)";

// Successful payments of one type, matching the totals on the payment cards
const PAYMENT_DETAILS_SQL = `
  SELECT p.id, p.user_id, p.collaboration_id, p.amount, p.payment_method, p.account_number,
         p.proof_screenshot_url, p.reference_id, p.created_at,
         u.email AS user_email,
         col.status AS contract_status, col.agreed_rate,
         c.title AS campaign_title,
         COALESCE(bp.company_name, ubp.company_name) AS company_name,
         COALESCE(ip.full_name, uip.full_name) AS influencer_name
  FROM payments p
  JOIN users u ON p.user_id = u.id
  LEFT JOIN business_profiles ubp ON ubp.user_id = u.id
  LEFT JOIN influencer_profiles uip ON uip.user_id = u.id
  LEFT JOIN collaborations col ON p.collaboration_id = col.id
  LEFT JOIN campaigns c ON col.campaign_id = c.id
  LEFT JOIN business_profiles bp ON c.business_id = bp.id
  LEFT JOIN influencer_profiles ip ON col.influencer_id = ip.id
  WHERE p.type = ? AND p.status = 'successful'
  ORDER BY p.created_at DESC, p.id DESC
`;

// The records behind each headline card on the admin dashboard.
// `related` lists what belongs to those records, such as the contracts of an account.
const CONTRACTS = { sql: CONTRACT_DETAILS_SQL };
const SUBSCRIPTION_PAYMENTS = { sql: PAYMENT_DETAILS_SQL, params: ['subscription_fee'] };
const OVERVIEW_DETAILS = {
  accounts: { related: CONTRACTS, sql: `
    SELECT u.id, u.email, u.role, u.status, u.created_at,
           COALESCE(bp.company_name, ip.full_name, u.email) AS display_name,
           ip.username,
           COALESCE(bp.city, ip.city) AS city,
           COALESCE(bp.category, ip.niche) AS category_or_niche,
           (SELECT COUNT(*) FROM campaigns c WHERE c.business_id = bp.id) AS campaign_count,
           (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.influencer_id = ip.id) AS pitch_count
    FROM users u
    LEFT JOIN business_profiles bp ON bp.user_id = u.id
    LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
    WHERE u.role != 'admin'
    ORDER BY u.created_at DESC, u.id DESC
  ` },
  contracts: CONTRACTS,
  campaigns: { related: CONTRACTS, sql: `
    SELECT c.id, c.title, c.description, c.category, c.target_platform, c.budget_per_influencer,
           c.required_influencers, c.accepted_influencers, c.deliverable_summary, c.deadline, c.status, c.created_at,
           bp.company_name,
           (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) AS pitch_count
    FROM campaigns c
    JOIN business_profiles bp ON c.business_id = bp.id
    ORDER BY c.created_at DESC, c.id DESC
  ` },
  proofs: { sql: `
    SELECT d.id, d.collaboration_id, d.submission_url, d.proof_image_url, d.notes, d.business_feedback,
           d.submitted_at, d.reviewed_at, col.agreed_rate, c.title AS campaign_title,
           bp.company_name, ip.full_name AS influencer_name, ip.username AS influencer_handle,
           -- The contract status describes the newest proof; earlier ones were replaced by it
           CASE
             WHEN EXISTS (SELECT 1 FROM deliverables newer
                          WHERE newer.collaboration_id = d.collaboration_id AND newer.id > d.id) THEN 'replaced'
             ELSE col.status
           END AS status
    FROM deliverables d
    JOIN collaborations col ON d.collaboration_id = col.id
    JOIN campaigns c ON col.campaign_id = c.id
    JOIN business_profiles bp ON col.business_id = bp.id
    JOIN influencer_profiles ip ON col.influencer_id = ip.id
    ORDER BY d.submitted_at DESC, d.id DESC
  ` },
  revenue: SUBSCRIPTION_PAYMENTS,
  subscriptions: { sql: BUSINESS_SUBSCRIPTIONS_SQL, related: SUBSCRIPTION_PAYMENTS },
  escrow: { sql: PAYMENT_DETAILS_SQL, params: ['escrow_hold'] },
  payouts: { sql: PAYMENT_DETAILS_SQL, params: ['escrow_release'] },
  warnings: { sql: `
    SELECT bm.id, bm.collaboration_id, bm.sender_id, bm.reason, bm.message_text, bm.created_at, bm.reviewed_at,
           u.role AS sender_role, u.email AS sender_email, u.status AS sender_status,
           c.title AS campaign_title, bp.company_name, ip.full_name AS influencer_name,
           (SELECT COUNT(*) FROM blocked_messages other WHERE other.sender_id = bm.sender_id) AS sender_total
    FROM blocked_messages bm
    JOIN users u ON bm.sender_id = u.id
    JOIN collaborations col ON bm.collaboration_id = col.id
    JOIN campaigns c ON col.campaign_id = c.id
    JOIN business_profiles bp ON col.business_id = bp.id
    JOIN influencer_profiles ip ON col.influencer_id = ip.id
    ORDER BY bm.reviewed_at IS NOT NULL, bm.id DESC
    LIMIT 500
  ` },
};

/**
 * List the records behind one dashboard card
 * GET /api/v1/admin/details/:section
 */
exports.getOverviewDetails = async (req, res, next) => {
  try {
    const { section } = req.params;
    if (!Object.hasOwn(OVERVIEW_DETAILS, section)) {
      return res.status(404).json({ status: 'error', message: 'Unknown dashboard section.' });
    }

    const pool = getPool();
    const { sql, params, related: relatedQuery } = OVERVIEW_DETAILS[section];
    const [items] = await pool.query(sql, params);
    const [related] = relatedQuery ? await pool.query(relatedQuery.sql, relatedQuery.params) : [[]];

    return res.status(200).json({ status: 'success', data: { items, related } });
  } catch (err) {
    next(err);
  }
};

/**
 * Count the blocked chat messages no admin has reviewed yet
 * GET /api/v1/admin/chat-warnings/unreviewed
 */
exports.getUnreviewedWarnings = async (req, res, next) => {
  try {
    const [[row]] = await getPool().query(
      'SELECT COUNT(*) AS total, COUNT(DISTINCT sender_id) AS senders FROM blocked_messages WHERE reviewed_at IS NULL'
    );
    return res.status(200).json({ status: 'success', data: row });
  } catch (err) {
    next(err);
  }
};

/**
 * Mark one blocked chat message as reviewed
 * PATCH /api/v1/admin/chat-warnings/:id/review
 */
exports.reviewWarning = async (req, res, next) => {
  try {
    const [result] = await getPool().query(
      'UPDATE blocked_messages SET reviewed_at = COALESCE(reviewed_at, NOW()) WHERE id = ?',
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Warning not found.' });
    }
    return res.status(200).json({ status: 'success', message: 'Warning marked as reviewed.' });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all users for admin moderation
 * GET /api/v1/admin/users
 */
exports.getUsers = async (req, res, next) => {
  try {
    const pool = getPool();
    const { role, status, search } = req.query;

    let whereClause = "u.role != 'admin'";
    const params = [];

    if (role && role !== 'all') {
      whereClause += ' AND u.role = ?';
      params.push(role);
    }

    if (status && status !== 'all') {
      whereClause += ' AND u.status = ?';
      params.push(status);
    }

    if (search && search.trim()) {
      whereClause += ' AND (u.email LIKE ? OR bp.company_name LIKE ? OR ip.full_name LIKE ? OR ip.username LIKE ?)';
      const queryPattern = `%${search.trim()}%`;
      params.push(queryPattern, queryPattern, queryPattern, queryPattern);
    }

    const [users] = await pool.query(
      `SELECT
         u.id,
         u.email,
         u.role,
         u.status,
         u.created_at,
         CASE
           WHEN u.role = 'business' THEN bp.company_name
           WHEN u.role = 'influencer' THEN ip.full_name
           ELSE 'Admin'
         END AS display_name,
         CASE
           WHEN u.role = 'business' THEN bp.company_name
           WHEN u.role = 'influencer' THEN ip.full_name
           ELSE 'Admin'
         END AS company_name,
         CASE
           WHEN u.role = 'influencer' THEN ip.username
           ELSE NULL
         END AS username,
         CASE
           WHEN u.role = 'business' THEN bp.city
           WHEN u.role = 'influencer' THEN ip.city
           ELSE 'N/A'
         END AS city,
         CASE
           WHEN u.role = 'business' THEN bp.category
           WHEN u.role = 'influencer' THEN ip.niche
           ELSE 'N/A'
         END AS category_or_niche,
         CASE
           WHEN u.role = 'business' THEN bp.logo_url
           WHEN u.role = 'influencer' THEN ip.avatar_url
           ELSE NULL
         END AS avatar_url
       FROM users u
       LEFT JOIN business_profiles bp ON bp.user_id = u.id
       LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
       WHERE ${whereClause}
       ORDER BY u.created_at DESC`,
      params
    );

    return res.status(200).json({
      status: 'success',
      data: { users },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle user status between active and suspended with Audit Logging
 * PATCH /api/v1/admin/users/:id/toggle-status
 */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const pool = getPool();

    const [users] = await pool.query('SELECT id, email, role, status FROM users WHERE id = ?', [id]);
    if (users.length === 0) {
      return res.status(404).json({ status: 'error', message: 'User not found' });
    }

    const targetUser = users[0];

    if (targetUser.role === 'admin') {
      return res.status(403).json({ status: 'error', message: 'Cannot suspend a Superadmin account' });
    }

    const newStatus = targetUser.status === 'active' ? 'suspended' : 'active';

    await pool.query('UPDATE users SET status = ? WHERE id = ?', [newStatus, id]);

    // Insert record into admin_audit_logs
    try {
      const action = newStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED';
      const logDetails = `User ${targetUser.email} status changed from ${targetUser.status} to ${newStatus}. Reason: ${
        reason || 'Superadmin manual status toggle'
      }`;

      await pool.query(
        'INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)',
        [req.user.id, action, id, logDetails.slice(0, 255)]
      );
    } catch (auditErr) {
      console.warn('[Audit Log Insert Warning]', auditErr.message);
    }

    return res.status(200).json({
      status: 'success',
      message: `User ${targetUser.email} status updated to ${newStatus}`,
      data: {
        userId: targetUser.id,
        newStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Permanently delete explicitly selected brand and influencer accounts
 * DELETE /api/v1/admin/users
 */
exports.deleteUsers = async (req, res, next) => {
  const { userIds } = req.body || {};

  if (
    !Array.isArray(userIds) ||
    userIds.length === 0 ||
    userIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'Provide one or more valid user IDs to delete.',
    });
  }

  const uniqueIds = [...new Set(userIds)];
  const pool = getPool();
  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const placeholders = uniqueIds.map(() => '?').join(', ');
    const [targets] = await connection.query(
      `SELECT id, email, role FROM users
       WHERE id IN (${placeholders}) AND role IN ('business', 'influencer')
       FOR UPDATE`,
      uniqueIds
    );

    if (targets.length !== uniqueIds.length) {
      await connection.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'One or more selected accounts do not exist or cannot be deleted.',
      });
    }

    for (const target of targets) {
      await connection.query(
        'INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)',
        [
          req.user.id,
          'USER_DELETED',
          target.id,
          `User ${target.email} (${target.role}) permanently deleted by an administrator.`.slice(0, 255),
        ]
      );
    }

    const [result] = await connection.query(
      `DELETE FROM users
       WHERE id IN (${placeholders}) AND role IN ('business', 'influencer')`,
      uniqueIds
    );

    if (result.affectedRows !== uniqueIds.length) {
      throw new Error('The selected accounts changed during deletion.');
    }

    await connection.commit();
    return res.status(200).json({
      status: 'success',
      message: `${result.affectedRows} account(s) deleted.`,
      data: { deletedUserIds: uniqueIds },
    });
  } catch (err) {
    if (connection) await connection.rollback();
    next(err);
  } finally {
    if (connection) connection.release();
  }
};

/**
 * List admin accounts without exposing credential fields
 * GET /api/v1/admin/admins
 */
exports.getAdmins = async (req, res, next) => {
  try {
    const pool = getPool();
    const [admins] = await pool.query(
      `SELECT id, email, status, created_at
       FROM users
       WHERE role = 'admin'
       ORDER BY created_at ASC`
    );

    return res.status(200).json({ status: 'success', data: { admins } });
  } catch (err) {
    next(err);
  }
};

/**
 * Create an admin account from the existing admin portal
 * POST /api/v1/admin/admins
 */
exports.createAdmin = async (req, res, next) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      status: 'error',
      message: 'A valid email address and password are required.',
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (
    cleanEmail.length > 191 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    return res.status(400).json({ status: 'error', message: 'Enter a valid email address.' });
  }

  const problem = passwordProblem(password, 'admin');
  if (problem) {
    return res.status(400).json({ status: 'error', message: problem });
  }

  let connection;
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    connection = await getPool().getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)',
      [cleanEmail, passwordHash, 'admin', 'active']
    );
    const [createdAdmins] = await connection.query(
      'SELECT id, email, status, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    const admin = createdAdmins[0];

    await connection.query(
      'INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)',
      [req.user.id, 'ADMIN_CREATED', admin.id, `Admin account ${cleanEmail} created.`.slice(0, 255)]
    );
    await connection.commit();

    return res.status(201).json({
      status: 'success',
      message: 'Admin account created.',
      data: { admin },
    });
  } catch (err) {
    if (connection) await connection.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        status: 'error',
        message: 'An account with this email already exists.',
      });
    }
    return next(err);
  } finally {
    if (connection) connection.release();
  }
};

/**
 * Get all campaigns for Superadmin moderation & inspection
 * GET /api/v1/admin/campaigns
 */
exports.getCampaignsForModeration = async (req, res, next) => {
  try {
    const pool = getPool();
    const { status, category, search } = req.query;

    let sql = `
      SELECT c.*, bp.company_name, bp.city as business_city, bp.category as business_category,
             u.email as business_email,
             (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) as total_applicants,
             (SELECT COUNT(*) FROM collaborations col WHERE col.campaign_id = c.id) as active_collaborations
      FROM campaigns c
      JOIN business_profiles bp ON c.business_id = bp.id
      JOIN users u ON bp.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      sql += ' AND c.status = ?';
      params.push(status);
    }

    if (category && category !== 'all') {
      sql += ' AND c.category = ?';
      params.push(category);
    }

    if (search && search.trim()) {
      sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR bp.company_name LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY c.created_at DESC LIMIT 100';

    const [campaigns] = await pool.query(sql, params);
    return res.status(200).json({ status: 'success', data: { campaigns } });
  } catch (err) {
    next(err);
  }
};

/**
 * Superadmin Campaign Takedown / Status Override with Audit Logging
 * PATCH /api/v1/admin/campaigns/:id/status
 */
exports.updateCampaignStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    const pool = getPool();

    if (!['published', 'cancelled', 'completed', 'draft'].includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: "Invalid status. Allowed values: 'published', 'cancelled', 'completed', 'draft'",
      });
    }

    const [campaigns] = await pool.query(
      'SELECT c.id, c.title, c.status, bp.company_name FROM campaigns c JOIN business_profiles bp ON c.business_id = bp.id WHERE c.id = ?',
      [id]
    );

    if (campaigns.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Campaign not found' });
    }

    const camp = campaigns[0];
    const prevStatus = camp.status;

    await pool.query('UPDATE campaigns SET status = ? WHERE id = ?', [status, id]);

    // Record into admin_audit_logs
    const action =
      status === 'cancelled'
        ? 'CAMPAIGN_TAKEDOWN'
        : status === 'published'
        ? 'CAMPAIGN_RESTORED'
        : 'CAMPAIGN_STATUS_OVERRIDE';

    const logDetails = `Campaign "${camp.title}" (${camp.company_name}) status changed from ${prevStatus} to ${status}. Reason: ${
      reason || 'Superadmin moderation action'
    }`;

    await pool.query(
      'INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)',
      [req.user.id, action, id, logDetails.slice(0, 255)]
    );

    return res.status(200).json({
      status: 'success',
      message: `Campaign status changed from ${prevStatus} to ${status}`,
      data: {
        campaignId: id,
        previousStatus: prevStatus,
        newStatus: status,
        action,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Platform Audit Logs for Compliance & Governance
 * GET /api/v1/admin/audit-logs
 */
exports.getAuditLogs = async (req, res, next) => {
  try {
    const pool = getPool();
    const { action, search } = req.query;

    let sql = `
      SELECT aal.id, aal.admin_id, aal.action, aal.target_id, aal.details, aal.created_at,
             u.email as admin_email
      FROM admin_audit_logs aal
      JOIN users u ON aal.admin_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (action && action !== 'all') {
      sql += ' AND aal.action = ?';
      params.push(action);
    }

    if (search && search.trim()) {
      sql += ' AND (aal.details LIKE ? OR aal.action LIKE ? OR u.email LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY aal.created_at DESC LIMIT 100';

    const [logs] = await pool.query(sql, params);

    return res.status(200).json({
      status: 'success',
      data: { logs },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get complete payments ledger, financial summary, and business subscription records
 * GET /api/v1/admin/payments
 */
exports.getPaymentsAndSubscriptions = async (req, res, next) => {
  try {
    const pool = getPool();
    const { type, method, search } = req.query;

    // 1. Financial Summary KPIs
    const [[summaryRow]] = await pool.query(`
      SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(CASE WHEN type = 'subscription_fee' AND status = 'successful' THEN amount ELSE 0 END), 0) AS total_subscription_revenue,
        SUM(CASE WHEN type = 'subscription_fee' AND status = 'successful' THEN 1 ELSE 0 END) AS subscription_payments_count,
        COALESCE(SUM(CASE WHEN type = 'escrow_hold' AND status = 'successful' THEN amount ELSE 0 END), 0) AS total_escrow_held,
        SUM(CASE WHEN type = 'escrow_hold' AND status = 'successful' THEN 1 ELSE 0 END) AS escrow_holds_count,
        COALESCE(SUM(CASE WHEN type = 'escrow_release' AND status = 'successful' THEN amount ELSE 0 END), 0) AS total_escrow_released,
        SUM(CASE WHEN type = 'escrow_release' AND status = 'successful' THEN 1 ELSE 0 END) AS escrow_releases_count,
        COALESCE(SUM(CASE WHEN status = 'successful' THEN amount ELSE 0 END), 0) AS total_processed_volume
      FROM payments
    `);

    // 2. Business Registration & Monthly Subscription Records (all registered businesses)
    const [subscriptions] = await pool.query(BUSINESS_SUBSCRIPTIONS_SQL);

    // 3. Complete Payment & Escrow Ledger with filters
    let txSql = `
      SELECT
        p.id,
        p.user_id,
        p.collaboration_id,
        p.amount,
        p.type,
        p.status,
        p.payment_method,
        p.account_number,
        p.proof_screenshot_url,
        p.reference_id,
        p.created_at,
        u.email AS user_email,
        u.role AS user_role,
        col.campaign_id,
        c.title AS campaign_title,
        COALESCE(bp.company_name, ubp.company_name) AS company_name,
        COALESCE(ip.full_name, uip.full_name) AS influencer_name
      FROM payments p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN business_profiles ubp ON ubp.user_id = u.id
      LEFT JOIN influencer_profiles uip ON uip.user_id = u.id
      LEFT JOIN collaborations col ON p.collaboration_id = col.id
      LEFT JOIN campaigns c ON col.campaign_id = c.id
      LEFT JOIN business_profiles bp ON c.business_id = bp.id
      LEFT JOIN influencer_profiles ip ON col.influencer_id = ip.id
      WHERE 1=1
    `;
    const txParams = [];

    if (type && type !== 'all') {
      txSql += ' AND p.type = ?';
      txParams.push(type);
    }

    if (method && method !== 'all') {
      txSql += ' AND p.payment_method = ?';
      txParams.push(method);
    }

    if (search && search.trim()) {
      txSql += ` AND (
        p.reference_id LIKE ?
        OR u.email LIKE ?
        OR ubp.company_name LIKE ?
        OR bp.company_name LIKE ?
        OR ip.full_name LIKE ?
        OR uip.full_name LIKE ?
        OR c.title LIKE ?
      )`;
      const term = `%${search.trim()}%`;
      txParams.push(term, term, term, term, term, term, term);
    }

    txSql += ' ORDER BY p.created_at DESC LIMIT 250';

    const [transactions] = await pool.query(txSql, txParams);

    const activeSubsCount = subscriptions.filter((s) => s.effective_status === 'active').length;
    const unpaidOrExpiredCount = subscriptions.length - activeSubsCount;

    return res.status(200).json({
      status: 'success',
      data: {
        payments_are_real: getPaymentAccounts().length > 0,
        summary: {
          total_transactions: Number(summaryRow.total_transactions || 0),
          total_subscription_revenue: Number(summaryRow.total_subscription_revenue || 0),
          subscription_payments_count: Number(summaryRow.subscription_payments_count || 0),
          total_escrow_held: Number(summaryRow.total_escrow_held || 0),
          escrow_holds_count: Number(summaryRow.escrow_holds_count || 0),
          total_escrow_released: Number(summaryRow.total_escrow_released || 0),
          escrow_releases_count: Number(summaryRow.escrow_releases_count || 0),
          total_processed_volume: Number(summaryRow.total_processed_volume || 0),
          active_subscriptions: activeSubsCount,
          unpaid_or_expired_businesses: unpaidOrExpiredCount,
        },
        subscriptions: subscriptions.map((s) => ({
          ...s,
          price_monthly: Number(s.price_monthly || 3000),
          total_subscription_paid: Number(s.total_subscription_paid || 0),
          payments_count: Number(s.payments_count || 0),
        })),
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
 * Permanently delete the payment records in `paymentIds`, or every one when `confirm` is DELETE.
 * Subscriptions are stored separately and are not affected.
 * DELETE /api/v1/admin/payments
 */
exports.deletePayments = async (req, res, next) => {
  const { paymentIds, confirm } = req.body || {};
  const deleteAll = paymentIds === undefined;

  if (deleteAll && confirm !== 'DELETE') {
    return res.status(400).json({ status: 'error', message: 'Type DELETE to confirm.' });
  }
  if (
    !deleteAll &&
    (!Array.isArray(paymentIds) ||
      paymentIds.length === 0 ||
      paymentIds.some((id) => !Number.isSafeInteger(id) || id <= 0))
  ) {
    return res.status(400).json({ status: 'error', message: 'Select one or more transactions to delete.' });
  }

  let connection;
  try {
    connection = await getPool().getConnection();
    await connection.beginTransaction();

    const [result] = deleteAll
      ? await connection.query(`DELETE FROM payments WHERE ${DELETABLE_PAYMENTS}`)
      : await connection.query(`DELETE FROM payments WHERE ${DELETABLE_PAYMENTS} AND id IN (?)`, [paymentIds]);
    await connection.query(
      'INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)',
      [
        req.user.id,
        'PAYMENTS_DELETED',
        null,
        deleteAll
          ? `All transaction history deleted (${result.affectedRows} records).`
          : `${result.affectedRows} selected transaction(s) deleted.`,
      ]
    );

    await connection.commit();
    return res.status(200).json({
      status: 'success',
      message: `${result.affectedRows} transaction(s) deleted.`,
      data: { deletedCount: result.affectedRows },
    });
  } catch (err) {
    if (connection) await connection.rollback();
    next(err);
  } finally {
    if (connection) connection.release();
  }
};
