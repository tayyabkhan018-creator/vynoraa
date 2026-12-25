const { getPool } = require('../config/db');
const { getPaymentAccounts } = require('../utils/paymentAccounts');

/**
 * Apply to a campaign (Influencers only)
 * POST /api/v1/applications
 */
exports.applyToCampaign = async (req, res, next) => {
  try {
    const { campaign_id, pitch_message, proposed_rate } = req.body;

    if (!campaign_id || !pitch_message || proposed_rate === undefined) {
      return res.status(400).json({
        status: 'error',
        message: 'Campaign ID, pitch message, and proposed rate are required',
      });
    }

    if (pitch_message.trim().length < 10) {
      return res.status(400).json({
        status: 'error',
        message: 'Pitch message must be at least 10 characters long',
      });
    }

    const rateNum = parseFloat(proposed_rate);
    if (isNaN(rateNum) || rateNum <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Proposed rate must be a valid positive amount',
      });
    }

    const pool = getPool();

    // 1. Get influencer profile
    const [profiles] = await pool.query(
      'SELECT id FROM influencer_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Influencer profile not found. Please complete your profile first.',
      });
    }

    const influencerId = profiles[0].id;

    // 2. Check campaign existence and capacity
    const [campaigns] = await pool.query(
      'SELECT id, title, status, deadline, required_influencers, accepted_influencers FROM campaigns WHERE id = ?',
      [campaign_id]
    );

    if (campaigns.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Campaign not found',
      });
    }

    const campaign = campaigns[0];

    if (campaign.status !== 'published') {
      return res.status(400).json({
        status: 'error',
        message: `Campaign is currently ${campaign.status} and cannot accept new applications`,
      });
    }

    if (campaign.accepted_influencers >= campaign.required_influencers) {
      return res.status(400).json({
        status: 'error',
        message: 'This campaign has already filled all available influencer slots',
      });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const deadlineStr = new Date(campaign.deadline).toISOString().split('T')[0];
    if (deadlineStr < todayStr) {
      return res.status(400).json({
        status: 'error',
        message: 'The deadline for applying to this campaign has passed',
      });
    }

    // 3. Check existing application
    const [existing] = await pool.query(
      'SELECT id, status FROM campaign_applications WHERE campaign_id = ? AND influencer_id = ?',
      [campaign_id, influencerId]
    );

    if (existing.length > 0) {
      const app = existing[0];
      if (app.status === 'withdrawn') {
        // Allow re-applying if previously withdrawn
        await pool.query(
          `UPDATE campaign_applications
           SET pitch_message = ?, proposed_rate = ?, status = 'pending', created_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [pitch_message.trim(), rateNum, app.id]
        );

        return res.status(200).json({
          status: 'success',
          message: 'Your application has been resubmitted successfully',
          data: { applicationId: app.id },
        });
      }

      return res.status(409).json({
        status: 'error',
        message: `You have already applied to this campaign (Current status: ${app.status})`,
      });
    }

    // 4. Insert new application
    const [insertResult] = await pool.query(
      `INSERT INTO campaign_applications (campaign_id, influencer_id, pitch_message, proposed_rate, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [campaign_id, influencerId, pitch_message.trim(), rateNum]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Application submitted successfully',
      data: { applicationId: insertResult.insertId },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all applications submitted by logged-in influencer
 * GET /api/v1/applications/my-applications
 */
exports.getMyApplications = async (req, res, next) => {
  try {
    const pool = getPool();

    const [profiles] = await pool.query(
      'SELECT id FROM influencer_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(200).json({ status: 'success', data: [] });
    }

    const influencerId = profiles[0].id;

    const [rows] = await pool.query(
      `SELECT
         ca.id,
         ca.campaign_id,
         ca.pitch_message,
         ca.proposed_rate,
         ca.status AS application_status,
         ca.created_at,
         c.title AS campaign_title,
         c.category AS campaign_category,
         c.budget_per_influencer,
         c.deadline,
         c.status AS campaign_status,
         c.image_url AS campaign_image_url,
         bp.company_name,
         bp.city AS business_city,
         bp.logo_url AS business_logo_url,
         col.id AS collaboration_id,
         col.status AS collaboration_status
       FROM campaign_applications ca
       JOIN campaigns c ON ca.campaign_id = c.id
       JOIN business_profiles bp ON c.business_id = bp.id
       LEFT JOIN collaborations col ON col.application_id = ca.id
       WHERE ca.influencer_id = ?
       ORDER BY ca.created_at DESC`,
      [influencerId]
    );

    return res.status(200).json({
      status: 'success',
      data: rows,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Check if the current influencer has applied to a specific campaign
 * GET /api/v1/applications/campaign/:campaignId/check
 */
exports.checkApplicationStatus = async (req, res, next) => {
  try {
    const { campaignId } = req.params;
    const pool = getPool();

    const [profiles] = await pool.query(
      'SELECT id FROM influencer_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(200).json({ status: 'success', data: { applied: false } });
    }

    const influencerId = profiles[0].id;

    const [rows] = await pool.query(
      `SELECT id, campaign_id, pitch_message, proposed_rate, status, created_at
       FROM campaign_applications
       WHERE campaign_id = ? AND influencer_id = ?`,
      [campaignId, influencerId]
    );

    if (rows.length === 0) {
      return res.status(200).json({ status: 'success', data: { applied: false } });
    }

    return res.status(200).json({
      status: 'success',
      data: {
        applied: true,
        application: rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all applications for a campaign (Business owner only)
 * GET /api/v1/applications/campaign/:campaignId
 */
exports.getCampaignApplications = async (req, res, next) => {
  try {
    const { campaignId } = req.params;
    const pool = getPool();

    // 1. Check business profile
    const [bizProfiles] = await pool.query(
      'SELECT id FROM business_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (bizProfiles.length === 0) {
      return res.status(403).json({
        status: 'error',
        message: 'Business profile not found',
      });
    }

    const businessId = bizProfiles[0].id;

    // 2. Verify campaign ownership
    const [campaigns] = await pool.query(
      `SELECT id, title, category, budget_per_influencer, required_influencers,
              accepted_influencers, deadline, status
       FROM campaigns
       WHERE id = ? AND business_id = ?`,
      [campaignId, businessId]
    );

    if (campaigns.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Campaign not found or you are not authorized to view its applicants',
      });
    }

    const campaign = campaigns[0];

    // 3. Fetch applications with influencer info
    const [applications] = await pool.query(
      `SELECT
         ca.id,
         ca.campaign_id,
         ca.influencer_id,
         ca.pitch_message,
         ca.proposed_rate,
         ca.status,
         ca.created_at,
         ip.full_name AS display_name,
         ip.username AS handle,
         ip.avatar_url,
         ip.city,
         ip.niche AS primary_category,
         ip.is_verified,
         ip.bio,
         col.id AS collaboration_id,
         col.status AS collaboration_status
       FROM campaign_applications ca
       JOIN influencer_profiles ip ON ca.influencer_id = ip.id
       LEFT JOIN collaborations col ON col.application_id = ca.id
       WHERE ca.campaign_id = ?
       ORDER BY
         CASE ca.status
           WHEN 'pending' THEN 1
           WHEN 'accepted' THEN 2
           WHEN 'rejected' THEN 3
           WHEN 'withdrawn' THEN 4
           ELSE 5
         END,
         ca.created_at DESC`,
      [campaignId]
    );

    // 4. Enrich applicants with their connected social accounts summary
    if (applications.length > 0) {
      const influencerIds = [...new Set(applications.map((a) => a.influencer_id))];
      const placeholders = influencerIds.map(() => '?').join(',');
      const [socials] = await pool.query(
        `SELECT influencer_id, platform, profile_url, follower_count AS followers_count
         FROM social_accounts
         WHERE influencer_id IN (${placeholders})`,
        influencerIds
      );

      const socialsByInfluencer = {};
      for (const soc of socials) {
        if (!socialsByInfluencer[soc.influencer_id]) {
          socialsByInfluencer[soc.influencer_id] = [];
        }
        socialsByInfluencer[soc.influencer_id].push(soc);
      }

      for (const app of applications) {
        app.socials = socialsByInfluencer[app.influencer_id] || [];
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        campaign,
        applications,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Accept application with Concurrency & Capacity Locking
 * PATCH /api/v1/applications/:id/accept
 */
exports.acceptApplication = async (req, res, next) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const applicationId = req.params.id;

    // 1. Verify business profile
    const [bizProfiles] = await pool.query(
      'SELECT id FROM business_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (bizProfiles.length === 0) {
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'Only registered businesses can accept applications',
      });
    }

    const businessId = bizProfiles[0].id;

    // 2. Start Atomic Transaction
    await connection.beginTransaction();

    // 3. Lock application and campaign records for update
    const [apps] = await connection.query(
      `SELECT
         ca.id,
         ca.campaign_id,
         ca.influencer_id,
         ca.proposed_rate,
         ca.status,
         c.business_id,
         c.required_influencers,
         c.accepted_influencers,
         c.status AS campaign_status,
         c.deadline,
         c.title AS campaign_title
       FROM campaign_applications ca
       JOIN campaigns c ON ca.campaign_id = c.id
       WHERE ca.id = ?
       FOR UPDATE`,
      [applicationId]
    );

    if (apps.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({
        status: 'error',
        message: 'Application not found',
      });
    }

    const app = apps[0];

    // Check ownership
    if (app.business_id !== businessId) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to accept applications for this campaign',
      });
    }

    // Check current application status
    if (app.status !== 'pending') {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: `Cannot accept an application with status '${app.status}'`,
      });
    }

    // Admins remove campaigns by cancelling them, so no new contract may start there
    if (app.campaign_status === 'cancelled') {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: 'This campaign was cancelled, so its pitches can no longer be accepted',
      });
    }

    // Capacity & Concurrency check: Ensure open slots exist
    if (app.accepted_influencers >= app.required_influencers) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: `Campaign capacity reached. All ${app.required_influencers} influencer slots have been filled.`,
      });
    }

    // 4. Update application status to 'accepted'
    await connection.query(
      "UPDATE campaign_applications SET status = 'accepted' WHERE id = ?",
      [applicationId]
    );

    // 5. Increment accepted_influencers count
    const newAcceptedCount = app.accepted_influencers + 1;
    const shouldCloseCampaign = newAcceptedCount >= app.required_influencers;
    const newCampaignStatus = shouldCloseCampaign ? 'in_progress' : app.campaign_status;

    await connection.query(
      'UPDATE campaigns SET accepted_influencers = ?, status = ? WHERE id = ?',
      [newAcceptedCount, newCampaignStatus, app.campaign_id]
    );

    // 6. Automatically instantiate Collaboration row
    const [collabResult] = await connection.query(
      `INSERT INTO collaborations (
         application_id,
         campaign_id,
         influencer_id,
         business_id,
         agreed_rate,
         status,
         due_date
       ) VALUES (?, ?, ?, ?, ?, 'in_progress', ?)`,
      [
        app.id,
        app.campaign_id,
        app.influencer_id,
        app.business_id,
        app.proposed_rate,
        app.deadline,
      ]
    );

    // With real payments the business has to pay the deposit itself, so only the demo records one here
    const paymentsAreReal = getPaymentAccounts().length > 0;
    const collabId = collabResult.insertId;
    const refId = `TXN-ESC-HOLD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    if (!paymentsAreReal) {
      await connection.query(
        `INSERT INTO payments (
           user_id,
           collaboration_id,
           amount,
           type,
           status,
           payment_method,
           reference_id
         ) VALUES (?, ?, ?, 'escrow_hold', 'successful', 'Mock JazzCash', ?)`,
        [req.user.id, collabId, app.proposed_rate, refId]
      );
    }

    // 7. Commit transaction
    await connection.commit();
    connection.release();

    return res.status(200).json({
      status: 'success',
      message: paymentsAreReal
        ? 'Pitch accepted! Pay the deposit so the creator can start.'
        : 'Application accepted! Collaboration initiated successfully.',
      data: {
        depositNeeded: paymentsAreReal,
        applicationId: app.id,
        collaborationId: collabResult.insertId,
        acceptedCount: newAcceptedCount,
        campaignStatus: newCampaignStatus,
      },
    });
  } catch (err) {
    await connection.rollback();
    connection.release();
    next(err);
  }
};

/**
 * Reject application
 * PATCH /api/v1/applications/:id/reject
 */
exports.rejectApplication = async (req, res, next) => {
  try {
    const applicationId = req.params.id;
    const pool = getPool();

    // 1. Verify business profile
    const [bizProfiles] = await pool.query(
      'SELECT id FROM business_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (bizProfiles.length === 0) {
      return res.status(403).json({
        status: 'error',
        message: 'Only registered businesses can reject applications',
      });
    }

    const businessId = bizProfiles[0].id;

    // 2. Check application and campaign ownership
    const [apps] = await pool.query(
      `SELECT ca.id, ca.status, c.business_id
       FROM campaign_applications ca
       JOIN campaigns c ON ca.campaign_id = c.id
       WHERE ca.id = ?`,
      [applicationId]
    );

    if (apps.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Application not found',
      });
    }

    const app = apps[0];

    if (app.business_id !== businessId) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to manage applications for this campaign',
      });
    }

    if (app.status !== 'pending') {
      return res.status(400).json({
        status: 'error',
        message: `Cannot reject an application with status '${app.status}'`,
      });
    }

    await pool.query(
      "UPDATE campaign_applications SET status = 'rejected' WHERE id = ?",
      [applicationId]
    );

    return res.status(200).json({
      status: 'success',
      message: 'Application declined successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Withdraw application (Influencer only)
 * DELETE /api/v1/applications/:id
 */
exports.withdrawApplication = async (req, res, next) => {
  try {
    const applicationId = req.params.id;
    const pool = getPool();

    const [profiles] = await pool.query(
      'SELECT id FROM influencer_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(403).json({
        status: 'error',
        message: 'Influencer profile not found',
      });
    }

    const influencerId = profiles[0].id;

    const [apps] = await pool.query(
      'SELECT id, status FROM campaign_applications WHERE id = ? AND influencer_id = ?',
      [applicationId, influencerId]
    );

    if (apps.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Application not found',
      });
    }

    const app = apps[0];

    if (app.status !== 'pending') {
      return res.status(400).json({
        status: 'error',
        message: `Cannot withdraw an application that is already '${app.status}'`,
      });
    }

    await pool.query(
      "UPDATE campaign_applications SET status = 'withdrawn' WHERE id = ?",
      [applicationId]
    );

    return res.status(200).json({
      status: 'success',
      message: 'Application withdrawn successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get aggregated metrics, recent activity & recommended gigs for Influencer Dashboard
 * GET /api/v1/applications/influencer/stats
 */
exports.getInfluencerDashboardStats = async (req, res, next) => {
  try {
    const pool = getPool();

    const [profiles] = await pool.query(
      'SELECT id, niche, city, min_rate FROM influencer_profiles WHERE user_id = ?',
      [req.user.id]
    );

    if (profiles.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Influencer profile not found' });
    }

    const influencerId = profiles[0].id;

    // 1. Proposal Application Stats
    const [[appStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_applications,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_applications,
        SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted_applications,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_applications
      FROM campaign_applications
      WHERE influencer_id = ?
    `, [influencerId]);

    // 2. Collaboration & Earnings Stats
    const [[collabStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_collaborations,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_collabs,
        SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END) AS submitted_collabs,
        SUM(CASE WHEN status = 'revision_requested' THEN 1 ELSE 0 END) AS revision_collabs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_collabs,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN agreed_rate ELSE 0 END), 0) AS total_earned_pkr,
        COALESCE(SUM(CASE WHEN status != 'completed' AND status != 'cancelled' THEN agreed_rate ELSE 0 END), 0) AS pipeline_value_pkr
      FROM collaborations
      WHERE influencer_id = ?
    `, [influencerId]);

    // 3. Recent applications (latest 4)
    const [recentApplications] = await pool.query(`
      SELECT
        ca.id,
        ca.campaign_id,
        ca.proposed_rate,
        ca.status,
        ca.created_at,
        c.title AS campaign_title,
        c.category AS campaign_category,
        c.target_platform,
        c.budget_per_influencer,
        bp.company_name,
        bp.city AS business_city,
        bp.logo_url AS business_logo_url
      FROM campaign_applications ca
      JOIN campaigns c ON ca.campaign_id = c.id
      JOIN business_profiles bp ON c.business_id = bp.id
      WHERE ca.influencer_id = ?
      ORDER BY ca.created_at DESC
      LIMIT 4
    `, [influencerId]);

    // 4. Active Collaborations (latest 4)
    const [activeCollaborations] = await pool.query(`
      SELECT
        col.id,
        col.agreed_rate,
        col.status,
        col.due_date,
        c.title AS campaign_title,
        c.target_platform,
        bp.company_name,
        bp.logo_url AS business_logo_url,
        (SELECT COUNT(*) FROM deliverables d WHERE d.collaboration_id = col.id) AS deliverables_count
      FROM collaborations col
      JOIN campaigns c ON col.campaign_id = c.id
      JOIN business_profiles bp ON col.business_id = bp.id
      WHERE col.influencer_id = ?
      ORDER BY
        CASE col.status
          WHEN 'revision_requested' THEN 1
          WHEN 'in_progress' THEN 2
          WHEN 'submitted' THEN 3
          ELSE 4
        END,
        col.created_at DESC
      LIMIT 4
    `, [influencerId]);

    // 5. Recommended Open Campaigns (published campaigns influencer hasn't applied to yet)
    const [recommendedCampaigns] = await pool.query(`
      SELECT
        c.id,
        c.title,
        c.category,
        c.target_platform,
        c.budget_per_influencer,
        c.deadline,
        (c.required_influencers - c.accepted_influencers) AS spots_left,
        bp.company_name,
        bp.city AS business_city,
        bp.logo_url AS business_logo_url
      FROM campaigns c
      JOIN business_profiles bp ON c.business_id = bp.id
      WHERE c.status = 'published'
        AND c.id NOT IN (
          SELECT campaign_id FROM campaign_applications WHERE influencer_id = ?
        )
      ORDER BY c.created_at DESC
      LIMIT 3
    `, [influencerId]);

    return res.status(200).json({
      status: 'success',
      data: {
        metrics: {
          totalApplications: Number(appStats.total_applications || 0),
          pendingApplications: Number(appStats.pending_applications || 0),
          acceptedApplications: Number(appStats.accepted_applications || 0),
          activeGigs: Number(collabStats.in_progress_collabs || 0) + Number(collabStats.submitted_collabs || 0) + Number(collabStats.revision_collabs || 0),
          revisionsNeeded: Number(collabStats.revision_collabs || 0),
          underReviewCount: Number(collabStats.submitted_collabs || 0),
          completedGigs: Number(collabStats.completed_collabs || 0),
          totalEarnedPkr: Number(collabStats.total_earned_pkr || 0),
          pipelineValuePkr: Number(collabStats.pipeline_value_pkr || 0),
        },
        recentApplications,
        activeCollaborations,
        recommendedCampaigns,
      },
    });
  } catch (err) {
    next(err);
  }
};
