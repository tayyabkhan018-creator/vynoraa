const { getPool } = require('../config/db');

const CANCELLED_MESSAGE = 'This campaign was cancelled. Message the VYNORA admins if you think it should be restored.';

// Browse all published campaigns (Public / Influencer)
async function listCampaigns(req, res) {
  const { category, platform, city, search } = req.query;
  const pool = getPool();

  try {
    let sql = `
      SELECT c.*, bp.company_name, bp.city as business_city, bp.category as business_category, bp.logo_url as business_logo,
             (c.required_influencers - c.accepted_influencers) as spots_left,
             (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) as total_applicants
      FROM campaigns c
      JOIN business_profiles bp ON c.business_id = bp.id
      JOIN users u ON bp.user_id = u.id
      WHERE c.status = 'published' AND u.status = 'active'
    `;
    const params = [];

    if (category && category !== 'All') {
      sql += ' AND c.category = ?';
      params.push(category);
    }

    if (platform && platform !== 'All') {
      sql += ' AND c.target_platform = ?';
      params.push(platform);
    }

    if (city && city !== 'All') {
      sql += ' AND bp.city = ?';
      params.push(city);
    }

    if (search) {
      sql += ' AND (c.title LIKE ? OR c.description LIKE ? OR bp.company_name LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY c.created_at DESC LIMIT 50';

    const [campaigns] = await pool.query(sql, params);
    return res.status(200).json({ status: 'success', data: { campaigns } });
  } catch (error) {
    console.error('[Campaign Controller] List campaigns error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve campaigns.' });
  }
}

// Get single campaign detail
async function getCampaignById(req, res) {
  const { id } = req.params;
  const pool = getPool();

  try {
    const [rows] = await pool.query(
      `SELECT c.*, bp.company_name, bp.contact_person, bp.city as business_city, bp.category as business_category, 
              bp.bio as business_bio, bp.website as business_website, bp.logo_url as business_logo,
              (c.required_influencers - c.accepted_influencers) as spots_left,
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) as total_applicants
       FROM campaigns c
       JOIN business_profiles bp ON c.business_id = bp.id
       JOIN users u ON bp.user_id = u.id
       WHERE c.id = ? AND u.status = 'active'`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Campaign not found.' });
    }

    return res.status(200).json({ status: 'success', data: { campaign: rows[0] } });
  } catch (error) {
    console.error('[Campaign Controller] Get campaign error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve campaign details.' });
  }
}

// Create new campaign (Business only)
async function createCampaign(req, res) {
  const {
    title,
    description,
    target_platform,
    category,
    budget_per_influencer,
    required_influencers,
    deliverable_summary,
    deadline,
    image_url,
    status = 'published',
  } = req.body;

  if (
    !title ||
    !description ||
    !category ||
    !budget_per_influencer ||
    !required_influencers ||
    !deliverable_summary ||
    !deadline
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'Title, description, category, budget, required influencers, deliverable summary, and deadline are required.',
    });
  }

  const pool = getPool();
  try {
    // 1. Get business profile ID
    const [[biz]] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [req.user.id]);
    if (!biz) {
      return res.status(404).json({ status: 'error', message: 'Business profile not found.' });
    }

    // 2. Check subscription active campaigns quota
    const [subs] = await pool.query(
      `SELECT sp.name, sp.max_active_campaigns
       FROM business_subscriptions bs
       JOIN subscription_plans sp ON bs.plan_id = sp.id
       WHERE bs.business_id = ? AND bs.status = 'active'
       ORDER BY bs.id DESC LIMIT 1`,
      [biz.id]
    );

    const maxAllowed = subs.length > 0 ? subs[0].max_active_campaigns : 2;
    const planName = subs.length > 0 ? subs[0].name : 'Starter';

    const [activeRows] = await pool.query(
      `SELECT COUNT(*) AS active_count
       FROM campaigns
       WHERE business_id = ? AND status IN ('published', 'in_progress')`,
      [biz.id]
    );

    const currentActive = activeRows[0]?.active_count || 0;
    if (currentActive >= maxAllowed) {
      return res.status(403).json({
        status: 'error',
        message: `Plan limit reached: You currently have ${currentActive} active campaigns on your ${planName} plan (maximum allowed: ${maxAllowed}). Upgrade to Growth or Scale to launch more campaigns.`,
        code: 'QUOTA_EXCEEDED',
      });
    }

    // 3. Insert campaign
    const [result] = await pool.query(
      `INSERT INTO campaigns 
       (business_id, title, description, target_platform, category, budget_per_influencer, required_influencers, deliverable_summary, deadline, image_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        biz.id,
        title.trim(),
        description.trim(),
        target_platform || 'instagram',
        category.trim(),
        Number(budget_per_influencer),
        Number(required_influencers),
        deliverable_summary.trim(),
        deadline,
        image_url || null,
        status,
      ]
    );

    const [created] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [result.insertId]);
    return res.status(201).json({
      status: 'success',
      message: 'Campaign created successfully.',
      data: { campaign: created[0] },
    });
  } catch (error) {
    console.error('[Campaign Controller] Create campaign error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to create campaign.' });
  }
}

// Update existing campaign (Business only with ownership verification)
async function updateCampaign(req, res) {
  const { id } = req.params;
  const {
    title,
    description,
    target_platform,
    category,
    budget_per_influencer,
    required_influencers,
    deliverable_summary,
    deadline,
    image_url,
  } = req.body;

  const pool = getPool();
  try {
    const [[biz]] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [req.user.id]);
    if (!biz) {
      return res.status(403).json({ status: 'error', message: 'Business profile not found.' });
    }

    // Verify ownership
    const [existing] = await pool.query('SELECT * FROM campaigns WHERE id = ? AND business_id = ?', [id, biz.id]);
    if (existing.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Campaign not found or unauthorized.' });
    }
    if (existing[0].status === 'cancelled') {
      return res.status(409).json({ status: 'error', message: CANCELLED_MESSAGE });
    }

    await pool.query(
      `UPDATE campaigns 
       SET title = ?, description = ?, target_platform = ?, category = ?, budget_per_influencer = ?, 
           required_influencers = ?, deliverable_summary = ?, deadline = ?, image_url = ?
       WHERE id = ? AND business_id = ?`,
      [
        title || existing[0].title,
        description || existing[0].description,
        target_platform || existing[0].target_platform,
        category || existing[0].category,
        budget_per_influencer ? Number(budget_per_influencer) : existing[0].budget_per_influencer,
        required_influencers ? Number(required_influencers) : existing[0].required_influencers,
        deliverable_summary || existing[0].deliverable_summary,
        deadline || existing[0].deadline,
        image_url !== undefined ? image_url : existing[0].image_url,
        id,
        biz.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [id]);
    return res.status(200).json({
      status: 'success',
      message: 'Campaign updated successfully.',
      data: { campaign: updated[0] },
    });
  } catch (error) {
    console.error('[Campaign Controller] Update campaign error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to update campaign.' });
  }
}

// Publish, unpublish or cancel a campaign.
// Cancelled is final here: admins take campaigns down that way, and only they can restore one.
async function updateCampaignStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['draft', 'published', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ status: 'error', message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }

  const pool = getPool();
  try {
    const [[biz]] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [req.user.id]);
    if (!biz) {
      return res.status(403).json({ status: 'error', message: 'Business profile not found.' });
    }

    const [result] = await pool.query(
      "UPDATE campaigns SET status = ? WHERE id = ? AND business_id = ? AND status IN ('draft', 'published')",
      [status, id, biz.id]
    );

    if (result.affectedRows === 0) {
      const [[campaign]] = await pool.query('SELECT status FROM campaigns WHERE id = ? AND business_id = ?', [id, biz.id]);
      if (campaign) {
        return res.status(409).json({
          status: 'error',
          message:
            campaign.status === 'cancelled'
              ? CANCELLED_MESSAGE
              : `The status of a campaign that is ${campaign.status.replace('_', ' ')} can no longer be changed.`,
        });
      }
      return res.status(404).json({ status: 'error', message: 'Campaign not found or unauthorized.' });
    }

    return res.status(200).json({
      status: 'success',
      message: `Campaign status changed to ${status}.`,
    });
  } catch (error) {
    console.error('[Campaign Controller] Status update error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to update campaign status.' });
  }
}

// Get campaigns owned by the authenticated business
async function getMyCampaigns(req, res) {
  const pool = getPool();
  try {
    const [[biz]] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [req.user.id]);
    if (!biz) {
      return res.status(404).json({ status: 'error', message: 'Business profile not found.' });
    }

    const [campaigns] = await pool.query(
      `SELECT c.*, 
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) as total_applicants,
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id AND ca.status = 'pending') as pending_applicants,
              (c.required_influencers - c.accepted_influencers) as spots_left
       FROM campaigns c
       WHERE c.business_id = ?
       ORDER BY c.created_at DESC`,
      [biz.id]
    );

    return res.status(200).json({ status: 'success', data: { campaigns } });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve your campaigns.' });
  }
}

// Get aggregated metrics & recent activity for Business Dashboard
async function getBusinessDashboardStats(req, res) {
  const pool = getPool();
  try {
    const [[biz]] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [req.user.id]);
    if (!biz) {
      return res.status(404).json({ status: 'error', message: 'Business profile not found.' });
    }

    const businessId = biz.id;

    // 1. Campaign & Budget stats
    const [[campaignStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_campaigns,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_campaigns,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_campaigns,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_campaigns,
        COALESCE(SUM(budget_per_influencer * accepted_influencers), 0) AS total_committed_budget
      FROM campaigns
      WHERE business_id = ?
    `, [businessId]);

    // 2. Application stats
    const [[appStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_applications,
        SUM(CASE WHEN ca.status = 'pending' THEN 1 ELSE 0 END) AS pending_applications,
        SUM(CASE WHEN ca.status = 'accepted' THEN 1 ELSE 0 END) AS accepted_applications
      FROM campaign_applications ca
      JOIN campaigns c ON ca.campaign_id = c.id
      WHERE c.business_id = ?
    `, [businessId]);

    // 3. Collaboration stats
    const [[collabStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_collaborations,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_collabs,
        SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS needs_review_collabs,
        SUM(CASE WHEN status = 'revision_requested' THEN 1 ELSE 0 END) AS revision_collabs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_collabs
      FROM collaborations
      WHERE business_id = ?
    `, [businessId]);

    // 4. Recent Applicants (latest 4)
    const [recentApplicants] = await pool.query(`
      SELECT
        ca.id,
        ca.campaign_id,
        ca.pitch_message,
        ca.proposed_rate,
        ca.status,
        ca.created_at,
        c.title AS campaign_title,
        ip.full_name AS influencer_name,
        ip.username AS influencer_handle,
        ip.avatar_url AS influencer_avatar_url,
        ip.city AS influencer_city,
        ip.is_verified
      FROM campaign_applications ca
      JOIN campaigns c ON ca.campaign_id = c.id
      JOIN influencer_profiles ip ON ca.influencer_id = ip.id
      WHERE c.business_id = ?
      ORDER BY ca.created_at DESC
      LIMIT 4
    `, [businessId]);

    // 5. Active Collaborations (latest 4)
    const [activeCollaborations] = await pool.query(`
      SELECT
        col.id,
        col.agreed_rate,
        col.status,
        col.due_date,
        col.created_at,
        c.title AS campaign_title,
        c.target_platform,
        ip.full_name AS influencer_name,
        ip.username AS influencer_handle,
        ip.avatar_url AS influencer_avatar_url
      FROM collaborations col
      JOIN campaigns c ON col.campaign_id = c.id
      JOIN influencer_profiles ip ON col.influencer_id = ip.id
      WHERE col.business_id = ?
      ORDER BY
        CASE col.status
          WHEN 'submitted' THEN 1
          WHEN 'revision_requested' THEN 2
          WHEN 'in_progress' THEN 3
          ELSE 4
        END,
        col.created_at DESC
      LIMIT 4
    `, [businessId]);

    return res.status(200).json({
      status: 'success',
      data: {
        metrics: {
          totalCampaigns: Number(campaignStats.total_campaigns || 0),
          activeCampaigns: Number(campaignStats.published_campaigns || 0) + Number(campaignStats.in_progress_campaigns || 0),
          completedCampaigns: Number(campaignStats.completed_campaigns || 0),
          totalApplications: Number(appStats.total_applications || 0),
          pendingApplications: Number(appStats.pending_applications || 0),
          totalCollaborations: Number(collabStats.total_collaborations || 0),
          needsReviewCount: Number(collabStats.needs_review_collabs || 0),
          activeCollaborationsCount: Number(collabStats.in_progress_collabs || 0) + Number(collabStats.needs_review_collabs || 0) + Number(collabStats.revision_collabs || 0),
          completedCollaborationsCount: Number(collabStats.completed_collabs || 0),
          committedBudget: Number(campaignStats.total_committed_budget || 0),
        },
        recentApplicants,
        activeCollaborations,
      },
    });
  } catch (error) {
    console.error('[Campaign Controller] Business dashboard stats error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve business dashboard statistics.' });
  }
}

module.exports = {
  listCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  updateCampaignStatus,
  getMyCampaigns,
  getBusinessDashboardStats,
};
