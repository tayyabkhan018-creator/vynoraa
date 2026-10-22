const { getPool } = require('../config/db');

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

    // 2. Insert campaign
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

// Toggle campaign status (draft, published, paused, cancelled)
async function updateCampaignStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['draft', 'published', 'in_progress', 'completed', 'cancelled'];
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
      'UPDATE campaigns SET status = ? WHERE id = ? AND business_id = ?',
      [status, id, biz.id]
    );

    if (result.affectedRows === 0) {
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
    console.error('[Campaign Controller] My campaigns error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve your campaigns.' });
  }
}

module.exports = {
  listCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  updateCampaignStatus,
  getMyCampaigns,
};
