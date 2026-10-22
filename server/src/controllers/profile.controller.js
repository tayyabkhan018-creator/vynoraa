const { getPool } = require('../config/db');

// Get authenticated business profile
async function getBusinessProfile(req, res) {
  const pool = getPool();
  try {
    const [rows] = await pool.query(
      `SELECT bp.*, u.email, u.status as account_status
       FROM business_profiles bp
       JOIN users u ON bp.user_id = u.id
       WHERE bp.user_id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Business profile not found.' });
    }

    return res.status(200).json({ status: 'success', data: { profile: rows[0] } });
  } catch (error) {
    console.error('[Profile Controller] Get business profile error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve profile.' });
  }
}

// Update authenticated business profile
async function updateBusinessProfile(req, res) {
  const { company_name, contact_person, phone, category, city, bio, website, logo_url } = req.body;

  if (!company_name || !contact_person || !phone || !category || !city) {
    return res.status(400).json({
      status: 'error',
      message: 'Company name, contact person, phone, category, and city are required.',
    });
  }

  const pool = getPool();
  try {
    await pool.query(
      `UPDATE business_profiles 
       SET company_name = ?, contact_person = ?, phone = ?, category = ?, city = ?, bio = ?, website = ?, logo_url = ?
       WHERE user_id = ?`,
      [
        company_name.trim(),
        contact_person.trim(),
        phone.trim(),
        category.trim(),
        city.trim(),
        bio || null,
        website || null,
        logo_url || null,
        req.user.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM business_profiles WHERE user_id = ?', [req.user.id]);
    return res.status(200).json({
      status: 'success',
      message: 'Business profile updated successfully.',
      data: { profile: updated[0] },
    });
  } catch (error) {
    console.error('[Profile Controller] Update business profile error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to update profile.' });
  }
}

// Get authenticated influencer profile + socials
async function getInfluencerProfile(req, res) {
  const pool = getPool();
  try {
    const [rows] = await pool.query(
      `SELECT ip.*, u.email, u.status as account_status
       FROM influencer_profiles ip
       JOIN users u ON ip.user_id = u.id
       WHERE ip.user_id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Influencer profile not found.' });
    }

    const profile = rows[0];
    const [socials] = await pool.query(
      'SELECT id, platform, profile_url, follower_count FROM social_accounts WHERE influencer_id = ?',
      [profile.id]
    );
    profile.socials = socials;

    return res.status(200).json({ status: 'success', data: { profile } });
  } catch (error) {
    console.error('[Profile Controller] Get influencer profile error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve profile.' });
  }
}

// Update authenticated influencer profile
async function updateInfluencerProfile(req, res) {
  const { full_name, phone, city, niche, bio, min_rate, avatar_url } = req.body;

  if (!full_name || !city || !niche) {
    return res.status(400).json({
      status: 'error',
      message: 'Full name, city, and content niche are required.',
    });
  }

  const pool = getPool();
  try {
    await pool.query(
      `UPDATE influencer_profiles
       SET full_name = ?, phone = ?, city = ?, niche = ?, bio = ?, min_rate = ?, avatar_url = ?
       WHERE user_id = ?`,
      [
        full_name.trim(),
        phone || null,
        city.trim(),
        niche.trim(),
        bio || null,
        Number(min_rate) || 0.00,
        avatar_url || null,
        req.user.id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM influencer_profiles WHERE user_id = ?', [req.user.id]);
    return res.status(200).json({
      status: 'success',
      message: 'Influencer profile updated successfully.',
      data: { profile: updated[0] },
    });
  } catch (error) {
    console.error('[Profile Controller] Update influencer profile error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to update profile.' });
  }
}

// Add or update social account
async function addOrUpdateSocialAccount(req, res) {
  const { platform, profile_url, follower_count } = req.body;

  if (!platform || !profile_url) {
    return res.status(400).json({ status: 'error', message: 'Platform and profile URL are required.' });
  }

  const pool = getPool();
  try {
    const [[inf]] = await pool.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [req.user.id]);
    if (!inf) {
      return res.status(404).json({ status: 'error', message: 'Influencer profile not found.' });
    }

    await pool.query(
      `INSERT INTO social_accounts (influencer_id, platform, profile_url, follower_count)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE profile_url = VALUES(profile_url), follower_count = VALUES(follower_count)`,
      [inf.id, platform, profile_url.trim(), Number(follower_count) || 0]
    );

    const [socials] = await pool.query('SELECT * FROM social_accounts WHERE influencer_id = ?', [inf.id]);
    return res.status(200).json({
      status: 'success',
      message: 'Social account saved successfully.',
      data: { socials },
    });
  } catch (error) {
    console.error('[Profile Controller] Save social account error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to save social account.' });
  }
}

// Delete social account
async function deleteSocialAccount(req, res) {
  const { id } = req.params;
  const pool = getPool();

  try {
    const [[inf]] = await pool.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [req.user.id]);
    if (!inf) {
      return res.status(404).json({ status: 'error', message: 'Influencer profile not found.' });
    }

    const [result] = await pool.query(
      'DELETE FROM social_accounts WHERE id = ? AND influencer_id = ?',
      [id, inf.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Social account not found or access denied.' });
    }

    return res.status(200).json({ status: 'success', message: 'Social account removed successfully.' });
  } catch (error) {
    console.error('[Profile Controller] Delete social account error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to delete social account.' });
  }
}

// Public / Business Discovery Directory of Influencers
async function listInfluencers(req, res) {
  const { niche, city, q } = req.query;
  const pool = getPool();

  try {
    let sql = `
      SELECT ip.id, ip.full_name, ip.username, ip.city, ip.niche, ip.bio, ip.avatar_url, ip.min_rate, ip.is_verified,
             COALESCE(SUM(sa.follower_count), 0) as total_followers
      FROM influencer_profiles ip
      JOIN users u ON ip.user_id = u.id
      LEFT JOIN social_accounts sa ON ip.id = sa.influencer_id
      WHERE u.status = 'active'
    `;
    const params = [];

    if (niche && niche !== 'All') {
      sql += ' AND ip.niche = ?';
      params.push(niche);
    }

    if (city && city !== 'All') {
      sql += ' AND ip.city = ?';
      params.push(city);
    }

    if (q) {
      sql += ' AND (ip.full_name LIKE ? OR ip.username LIKE ? OR ip.bio LIKE ?)';
      const term = `%${q.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' GROUP BY ip.id ORDER BY ip.is_verified DESC, total_followers DESC LIMIT 50';

    const [creators] = await pool.query(sql, params);

    // Retrieve active socials for each creator
    for (const creator of creators) {
      const [socials] = await pool.query(
        'SELECT platform, profile_url, follower_count FROM social_accounts WHERE influencer_id = ?',
        [creator.id]
      );
      creator.socials = socials;
    }

    return res.status(200).json({
      status: 'success',
      data: { creators },
    });
  } catch (error) {
    console.error('[Profile Controller] List influencers error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve influencers.' });
  }
}

// Get public influencer profile by ID
async function getInfluencerById(req, res) {
  const { id } = req.params;
  const pool = getPool();

  try {
    const [rows] = await pool.query(
      `SELECT ip.id, ip.full_name, ip.username, ip.city, ip.niche, ip.bio, ip.avatar_url, ip.min_rate, ip.is_verified, ip.created_at
       FROM influencer_profiles ip
       JOIN users u ON ip.user_id = u.id
       WHERE ip.id = ? AND u.status = 'active'`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Influencer not found.' });
    }

    const creator = rows[0];
    const [socials] = await pool.query(
      'SELECT platform, profile_url, follower_count FROM social_accounts WHERE influencer_id = ?',
      [creator.id]
    );
    creator.socials = socials;

    return res.status(200).json({ status: 'success', data: { creator } });
  } catch (error) {
    console.error('[Profile Controller] Get influencer by ID error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve creator profile.' });
  }
}

module.exports = {
  getBusinessProfile,
  updateBusinessProfile,
  getInfluencerProfile,
  updateInfluencerProfile,
  addOrUpdateSocialAccount,
  deleteSocialAccount,
  listInfluencers,
  getInfluencerById,
};
