const { getPool } = require('../config/db');
const { cleanWebUrl } = require('../utils/webUrl');
const { getPaymentAccounts } = require('../utils/paymentAccounts');

// The newest deposit and payout of a contract: 'pending', 'successful', 'failed' or NULL when there is none
const PAYMENT_STATUS_SQL = `
         (
           SELECT p.status FROM payments p
           WHERE p.collaboration_id = col.id AND p.type = 'escrow_hold' ORDER BY p.id DESC LIMIT 1
         ) AS deposit_status,
         (
           SELECT p.status FROM payments p
           WHERE p.collaboration_id = col.id AND p.type = 'escrow_release' ORDER BY p.id DESC LIMIT 1
         ) AS payout_status`;

// A contract without a deposit waits for one, unless payments are a demo
function withDepositStatus(contract) {
  const isUnpaid =
    !contract.deposit_status && contract.status === 'in_progress' && getPaymentAccounts().length > 0;
  return isUnpaid ? { ...contract, deposit_status: 'unpaid' } : contract;
}

/**
 * Get all collaborations for the logged-in user (Business or Influencer)
 * GET /api/v1/collaborations
 * Query params: ?status=all|in_progress|submitted|revision_requested|completed
 */
exports.getCollaborations = async (req, res, next) => {
  try {
    const pool = getPool();
    const { role, id: userId } = req.user;
    const { status } = req.query;

    let profileId = null;
    let whereClause = '';
    const queryParams = [];

    if (role === 'business') {
      const [biz] = await pool.query(
        'SELECT id FROM business_profiles WHERE user_id = ?',
        [userId]
      );
      if (biz.length === 0) {
        return res.status(200).json({ status: 'success', data: [] });
      }
      profileId = biz[0].id;
      whereClause = 'col.business_id = ?';
      queryParams.push(profileId);
    } else if (role === 'influencer') {
      const [inf] = await pool.query(
        'SELECT id FROM influencer_profiles WHERE user_id = ?',
        [userId]
      );
      if (inf.length === 0) {
        return res.status(200).json({ status: 'success', data: [] });
      }
      profileId = inf[0].id;
      whereClause = 'col.influencer_id = ?';
      queryParams.push(profileId);
    } else if (role === 'admin') {
      whereClause = '1 = 1';
    } else {
      return res.status(403).json({
        status: 'error',
        message: 'Unauthorized role',
      });
    }

    if (status && status !== 'all') {
      whereClause += ' AND col.status = ?';
      queryParams.push(status);
    }

    const [rows] = await pool.query(
      `SELECT
         col.id,
         col.application_id,
         col.campaign_id,
         col.influencer_id,
         col.business_id,
         col.agreed_rate,
         col.status,
         col.due_date,
         col.created_at,
         col.completed_at,
         c.title AS campaign_title,
         c.category AS campaign_category,
         c.target_platform AS campaign_platform,
         c.deliverable_summary,
         c.image_url AS campaign_image_url,
         bp.company_name,
         bp.city AS business_city,
         bp.logo_url AS business_logo_url,
         ip.full_name AS influencer_name,
         ip.username AS influencer_handle,
         ip.avatar_url AS influencer_avatar_url,
         ip.is_verified AS influencer_verified,
         (
           SELECT COUNT(*) FROM deliverables d WHERE d.collaboration_id = col.id
         ) AS deliverables_count,
         (
           SELECT d.submitted_at FROM deliverables d WHERE d.collaboration_id = col.id ORDER BY d.submitted_at DESC LIMIT 1
         ) AS last_deliverable_submitted_at,
         ${PAYMENT_STATUS_SQL}
       FROM collaborations col
       JOIN campaigns c ON col.campaign_id = c.id
       JOIN business_profiles bp ON col.business_id = bp.id
       JOIN influencer_profiles ip ON col.influencer_id = ip.id
       WHERE ${whereClause}
       ORDER BY
         CASE col.status
           WHEN 'submitted' THEN 1
           WHEN 'revision_requested' THEN 2
           WHEN 'in_progress' THEN 3
           WHEN 'completed' THEN 4
           ELSE 5
         END,
         col.created_at DESC`,
      queryParams
    );

    return res.status(200).json({
      status: 'success',
      data: rows.map(withDepositStatus),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single collaboration by ID with full details, participants and deliverables history
 * GET /api/v1/collaborations/:id
 */
exports.getCollaborationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = getPool();
    const { role, id: userId } = req.user;

    const [collabs] = await pool.query(
      `SELECT
         col.id,
         col.application_id,
         col.campaign_id,
         col.influencer_id,
         col.business_id,
         col.agreed_rate,
         col.status,
         col.due_date,
         col.created_at,
         col.completed_at,
         c.title AS campaign_title,
         c.description AS campaign_description,
         c.category AS campaign_category,
         c.target_platform AS campaign_platform,
         c.deliverable_summary,
         c.budget_per_influencer,
         c.image_url AS campaign_image_url,
         c.status AS campaign_status,
         bp.user_id AS business_user_id,
         bp.company_name,
         bp.contact_person,
         bp.category AS business_category,
         bp.bio AS business_bio,
         bp.city AS business_city,
         bp.phone AS business_phone,
         bp.logo_url AS business_logo_url,
         bp.website AS business_website,
         bu.email AS business_email,
         ip.user_id AS influencer_user_id,
         ip.full_name AS influencer_name,
         ip.username AS influencer_handle,
         ip.avatar_url AS influencer_avatar_url,
         ip.city AS influencer_city,
         ip.niche AS influencer_niche,
         ip.phone AS influencer_phone,
         ip.is_verified AS influencer_verified,
         iu.email AS influencer_email,
         ca.pitch_message,
         ${PAYMENT_STATUS_SQL},
         (
           col.status NOT IN ('completed', 'cancelled') AND EXISTS (
             SELECT 1 FROM payments p
             WHERE p.collaboration_id = col.id AND p.type = 'escrow_hold' AND p.status = 'successful'
               AND p.proof_screenshot_url IS NOT NULL
           )
         ) AS can_refund
       FROM collaborations col
       JOIN campaigns c ON col.campaign_id = c.id
       JOIN business_profiles bp ON col.business_id = bp.id
       JOIN users bu ON bp.user_id = bu.id
       JOIN influencer_profiles ip ON col.influencer_id = ip.id
       JOIN users iu ON ip.user_id = iu.id
       JOIN campaign_applications ca ON col.application_id = ca.id
       WHERE col.id = ?`,
      [id]
    );

    if (collabs.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Collaboration not found',
      });
    }

    const collaboration = collabs[0];

    // Authorization check: User must be either the business, influencer, or admin
    const isParticipant =
      collaboration.business_user_id === userId ||
      collaboration.influencer_user_id === userId ||
      role === 'admin';

    if (!isParticipant) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to view this collaboration',
      });
    }

    // Brands and creators must keep their contact on the platform, so only admins get these
    if (role !== 'admin') {
      delete collaboration.business_email;
      delete collaboration.business_phone;
      delete collaboration.influencer_email;
      delete collaboration.influencer_phone;
    }

    // Fetch influencer socials
    const [socials] = await pool.query(
      `SELECT platform, profile_url, follower_count
       FROM social_accounts
       WHERE influencer_id = ?`,
      [collaboration.influencer_id]
    );

    // Fetch all deliverables for this collaboration
    const [deliverables] = await pool.query(
      `SELECT
         id,
         collaboration_id,
         submission_url,
         proof_image_url,
         notes,
         business_feedback,
         submitted_at,
         reviewed_at
       FROM deliverables
       WHERE collaboration_id = ?
       ORDER BY submitted_at ASC`,
      [id]
    );

    return res.status(200).json({
      status: 'success',
      data: {
        ...withDepositStatus(collaboration),
        socials,
        deliverables,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Submit deliverable proof (Influencer only)
 * POST /api/v1/collaborations/:id/deliverables
 */
exports.submitDeliverable = async (req, res, next) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const { submission_url, proof_image_url, notes } = req.body;
    const userId = req.user.id;

    // 1. Validate submission_url
    if (!submission_url || typeof submission_url !== 'string' || !submission_url.trim()) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: 'A valid live post or content URL is required (e.g. Instagram reel, TikTok link)',
      });
    }

    const cleanUrl = cleanWebUrl(submission_url);
    if (!cleanUrl) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: 'Paste the full link to the post, starting with https:// and up to 255 characters long',
      });
    }

    // 2. Fetch collaboration and verify ownership
    const [profiles] = await pool.query(
      'SELECT id FROM influencer_profiles WHERE user_id = ?',
      [userId]
    );

    if (profiles.length === 0) {
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'Influencer profile not found',
      });
    }

    const influencerId = profiles[0].id;

    await connection.beginTransaction();

    const [collabs] = await connection.query(
      `SELECT id, influencer_id, status FROM collaborations WHERE id = ? FOR UPDATE`,
      [id]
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

    if (collab.influencer_id !== influencerId) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'You are not the assigned influencer for this collaboration',
      });
    }

    // Allow submission only if in_progress or revision_requested
    if (collab.status !== 'in_progress' && collab.status !== 'revision_requested') {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: `Cannot submit deliverables while collaboration is '${collab.status}'`,
      });
    }

    // With real payments the creator starts only after VYNORA has the deposit
    if (collab.status === 'in_progress' && getPaymentAccounts().length > 0) {
      const [deposits] = await connection.query(
        "SELECT id FROM payments WHERE collaboration_id = ? AND type = 'escrow_hold' AND status = 'successful' LIMIT 1",
        [id]
      );
      if (deposits.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(409).json({
          status: 'error',
          message: 'The business has not paid the deposit yet. Wait for it before you start.',
        });
      }
    }

    // 3. Insert Deliverable record
    const [insertResult] = await connection.query(
      `INSERT INTO deliverables (
         collaboration_id,
         submission_url,
         proof_image_url,
         notes,
         submitted_at
       ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [
        id,
        cleanUrl,
        proof_image_url ? proof_image_url.trim() : null,
        notes ? notes.trim() : null,
      ]
    );

    // 4. Update Collaboration status to 'submitted'
    await connection.query(
      "UPDATE collaborations SET status = 'submitted' WHERE id = ?",
      [id]
    );

    await connection.commit();
    connection.release();

    return res.status(201).json({
      status: 'success',
      message: 'Deliverable proof submitted successfully! The business has been notified for review.',
      data: {
        deliverableId: insertResult.insertId,
        collaborationStatus: 'submitted',
      },
    });
  } catch (err) {
    await connection.rollback();
    connection.release();
    next(err);
  }
};

/**
 * Review deliverable (Business only) - Approve or Request Revision
 * PATCH /api/v1/collaborations/:id/review
 */
exports.reviewDeliverable = async (req, res, next) => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const { action, feedback } = req.body;
    const userId = req.user.id;

    if (!['approve', 'request_revision'].includes(action)) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: "Invalid action. Must be either 'approve' or 'request_revision'",
      });
    }

    if (action === 'request_revision' && (!feedback || !feedback.trim())) {
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: 'Please provide detailed revision notes so the creator knows what to modify',
      });
    }

    // 1. Verify business profile
    const [bizProfiles] = await pool.query(
      'SELECT id FROM business_profiles WHERE user_id = ?',
      [userId]
    );

    if (bizProfiles.length === 0) {
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'Business profile not found',
      });
    }

    const businessId = bizProfiles[0].id;

    await connection.beginTransaction();

    // 2. Lock collaboration
    const [collabs] = await connection.query(
      `SELECT col.id, col.business_id, col.campaign_id, col.status, c.accepted_influencers
       FROM collaborations col
       JOIN campaigns c ON col.campaign_id = c.id
       WHERE col.id = ?
       FOR UPDATE`,
      [id]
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

    if (collab.business_id !== businessId) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to review deliverables for this campaign',
      });
    }

    if (collab.status !== 'submitted') {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        status: 'error',
        message: `Cannot review collaboration with status '${collab.status}'. A deliverable must be in 'submitted' state.`,
      });
    }

    // 3. Find latest deliverable record
    const [delivRows] = await connection.query(
      `SELECT id FROM deliverables WHERE collaboration_id = ? ORDER BY submitted_at DESC LIMIT 1 FOR UPDATE`,
      [id]
    );

    const latestDeliverableId = delivRows.length > 0 ? delivRows[0].id : null;

    if (latestDeliverableId) {
      await connection.query(
        `UPDATE deliverables
         SET business_feedback = ?, reviewed_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [feedback ? feedback.trim() : null, latestDeliverableId]
      );
    }

    // 4. Update collaboration state based on action
    if (action === 'approve') {
      await connection.query(
        `UPDATE collaborations
         SET status = 'completed', completed_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [id]
      );

      // Check if all collaborations for this campaign are now completed
      const [remainingActive] = await connection.query(
        `SELECT COUNT(*) AS active_count
         FROM collaborations
         WHERE campaign_id = ? AND status != 'completed' AND status != 'cancelled'`,
        [collab.campaign_id]
      );

      let campaignStatus = 'in_progress';
      if (remainingActive[0].active_count === 0) {
        await connection.query(
          "UPDATE campaigns SET status = 'completed' WHERE id = ?",
          [collab.campaign_id]
        );
        campaignStatus = 'completed';
      }

      // A real deposit has payment proof. Its payout waits until an admin has sent the money to the creator.
      const [realDeposits] = await connection.query(
        `SELECT id FROM payments
         WHERE collaboration_id = ? AND type = 'escrow_hold' AND status = 'successful'
           AND proof_screenshot_url IS NOT NULL LIMIT 1`,
        [id]
      );
      const isReal = realDeposits.length > 0;

      const [collabMeta] = await connection.query(
        `SELECT col.agreed_rate, ip.user_id as creator_user_id
         FROM collaborations col
         JOIN influencer_profiles ip ON col.influencer_id = ip.id
         WHERE col.id = ?`,
        [id]
      );

      if (collabMeta.length > 0) {
        const creatorUserId = collabMeta[0].creator_user_id;
        const agreedRate = collabMeta[0].agreed_rate;
        const refId = `TXN-ESC-REL-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await connection.query(
          `INSERT INTO payments (
             user_id,
             collaboration_id,
             amount,
             type,
             status,
             payment_method,
             reference_id
           ) VALUES (?, ?, ?, 'escrow_release', ?, ?, ?)`,
          [
            creatorUserId,
            id,
            agreedRate,
            isReal ? 'pending' : 'successful',
            isReal ? 'Not chosen yet' : 'Mock JazzCash',
            refId,
          ]
        );
      }

      await connection.commit();
      connection.release();

      return res.status(200).json({
        status: 'success',
        message: 'Deliverable approved and collaboration marked as completed!',
        data: {
          collaborationStatus: 'completed',
          campaignStatus,
        },
      });
    } else {
      // request_revision
      await connection.query(
        "UPDATE collaborations SET status = 'revision_requested' WHERE id = ?",
        [id]
      );

      await connection.commit();
      connection.release();

      return res.status(200).json({
        status: 'success',
        message: 'Revision requested. The creator has been notified with your feedback.',
        data: {
          collaborationStatus: 'revision_requested',
        },
      });
    }
  } catch (err) {
    await connection.rollback();
    connection.release();
    next(err);
  }
};
