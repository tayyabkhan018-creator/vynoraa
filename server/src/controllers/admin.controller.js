const { getPool } = require('../config/db');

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
        recentUsers,
        recentCampaigns,
      },
    });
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
    const { role, status, q } = req.query;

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

    if (q && q.trim()) {
      whereClause += ' AND (u.email LIKE ? OR bp.company_name LIKE ? OR ip.full_name LIKE ? OR ip.username LIKE ?)';
      const queryPattern = `%${q.trim()}%`;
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
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle user status between active and suspended
 * PATCH /api/v1/admin/users/:id/toggle-status
 */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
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

    // Optional audit log insert
    try {
      await pool.query(
        `INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, details)
         VALUES (?, ?, 'user', ?, ?)`,
        [
          req.user.id,
          newStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
          id,
          JSON.stringify({ previousStatus: targetUser.status, newStatus, email: targetUser.email }),
        ]
      );
    } catch (auditErr) {
      console.warn('[Audit Log Warning]', auditErr.message);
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
