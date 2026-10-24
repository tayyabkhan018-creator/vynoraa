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
