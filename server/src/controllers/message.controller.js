const { getPool } = require('../config/db');

/**
 * Helper: Verify that the user is a valid participant (business or influencer or admin) in a collaboration
 * Returns the collaboration row or null
 */
async function verifyCollaborationParticipant(pool, collaborationId, userId, userRole) {
  if (userRole === 'admin') {
    const [rows] = await pool.query('SELECT * FROM collaborations WHERE id = ?', [collaborationId]);
    return rows[0] || null;
  }

  const [rows] = await pool.query(
    `SELECT col.*,
            bp.user_id AS business_user_id,
            ip.user_id AS influencer_user_id
     FROM collaborations col
     JOIN business_profiles bp ON col.business_id = bp.id
     JOIN influencer_profiles ip ON col.influencer_id = ip.id
     WHERE col.id = ?`,
    [collaborationId]
  );

  if (rows.length === 0) return null;

  const collab = rows[0];
  const isParticipant =
    collab.business_user_id === userId || collab.influencer_user_id === userId;

  return isParticipant ? collab : null;
}

/**
 * Get all conversations (threads) for the logged-in user
 * GET /api/v1/messages/conversations
 */
exports.getConversations = async (req, res, next) => {
  try {
    const pool = getPool();
    const { id: userId, role } = req.user;

    let profileWhere = '';
    const params = [];

    if (role === 'business') {
      const [biz] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [userId]);
      if (biz.length === 0) return res.status(200).json({ status: 'success', data: [] });
      profileWhere = 'col.business_id = ?';
      params.push(biz[0].id);
    } else if (role === 'influencer') {
      const [inf] = await pool.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [userId]);
      if (inf.length === 0) return res.status(200).json({ status: 'success', data: [] });
      profileWhere = 'col.influencer_id = ?';
      params.push(inf[0].id);
    } else if (role === 'admin') {
      profileWhere = '1 = 1';
    } else {
      return res.status(403).json({ status: 'error', message: 'Unauthorized role' });
    }

    const [rows] = await pool.query(
      `SELECT
         col.id AS collaboration_id,
         col.status AS collaboration_status,
         col.agreed_rate,
         c.title AS campaign_title,
         c.target_platform AS campaign_platform,
         bp.user_id AS business_user_id,
         bp.company_name,
         bp.logo_url AS business_logo_url,
         ip.user_id AS influencer_user_id,
         ip.full_name AS influencer_name,
         ip.username AS influencer_handle,
         ip.avatar_url AS influencer_avatar_url,
         (
           SELECT m.message_text
           FROM messages m
           WHERE m.collaboration_id = col.id
           ORDER BY m.created_at DESC
           LIMIT 1
         ) AS last_message_text,
         (
           SELECT m.created_at
           FROM messages m
           WHERE m.collaboration_id = col.id
           ORDER BY m.created_at DESC
           LIMIT 1
         ) AS last_message_time,
         (
           SELECT m.sender_id
           FROM messages m
           WHERE m.collaboration_id = col.id
           ORDER BY m.created_at DESC
           LIMIT 1
         ) AS last_message_sender_id,
         (
           SELECT COUNT(*)
           FROM messages m
           WHERE m.collaboration_id = col.id
             AND m.sender_id != ?
             AND m.is_read = FALSE
         ) AS unread_count
       FROM collaborations col
       JOIN campaigns c ON col.campaign_id = c.id
       JOIN business_profiles bp ON col.business_id = bp.id
       JOIN influencer_profiles ip ON col.influencer_id = ip.id
       WHERE ${profileWhere}
       ORDER BY
         COALESCE(last_message_time, col.created_at) DESC`,
      [userId, ...params]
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
 * Get message thread for a specific collaboration
 * GET /api/v1/messages/collaboration/:collaborationId
 */
exports.getCollaborationMessages = async (req, res, next) => {
  try {
    const { collaborationId } = req.params;
    const pool = getPool();
    const { id: userId, role } = req.user;

    const collab = await verifyCollaborationParticipant(pool, collaborationId, userId, role);
    if (!collab) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to view messages for this collaboration',
      });
    }

    // Mark messages sent by the other party as read
    await pool.query(
      `UPDATE messages
       SET is_read = TRUE
       WHERE collaboration_id = ? AND sender_id != ? AND is_read = FALSE`,
      [collaborationId, userId]
    );

    // Fetch all messages in the thread
    const [messages] = await pool.query(
      `SELECT
         m.id,
         m.collaboration_id,
         m.sender_id,
         m.message_text,
         m.is_read,
         m.created_at,
         u.role AS sender_role,
         u.email AS sender_email,
         CASE
           WHEN u.role = 'business' THEN bp.company_name
           WHEN u.role = 'influencer' THEN ip.full_name
           ELSE 'System Admin'
         END AS sender_name,
         CASE
           WHEN u.role = 'business' THEN bp.logo_url
           WHEN u.role = 'influencer' THEN ip.avatar_url
           ELSE NULL
         END AS sender_avatar
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       LEFT JOIN business_profiles bp ON bp.user_id = u.id
       LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
       WHERE m.collaboration_id = ?
       ORDER BY m.created_at ASC`,
      [collaborationId]
    );

    return res.status(200).json({
      status: 'success',
      data: messages,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Send a message in a collaboration thread
 * POST /api/v1/messages/collaboration/:collaborationId
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { collaborationId } = req.params;
    const { message_text } = req.body;
    const pool = getPool();
    const { id: userId, role } = req.user;

    if (!message_text || typeof message_text !== 'string' || !message_text.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Message text cannot be empty',
      });
    }

    if (message_text.length > 4000) {
      return res.status(400).json({
        status: 'error',
        message: 'Message exceeds maximum length of 4000 characters',
      });
    }

    const collab = await verifyCollaborationParticipant(pool, collaborationId, userId, role);
    if (!collab) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to send messages for this collaboration',
      });
    }

    const [insertResult] = await pool.query(
      `INSERT INTO messages (collaboration_id, sender_id, message_text, is_read)
       VALUES (?, ?, ?, FALSE)`,
      [collaborationId, userId, message_text.trim()]
    );

    // Fetch the newly inserted message with sender metadata
    const [rows] = await pool.query(
      `SELECT
         m.id,
         m.collaboration_id,
         m.sender_id,
         m.message_text,
         m.is_read,
         m.created_at,
         u.role AS sender_role,
         u.email AS sender_email,
         CASE
           WHEN u.role = 'business' THEN bp.company_name
           WHEN u.role = 'influencer' THEN ip.full_name
           ELSE 'System Admin'
         END AS sender_name,
         CASE
           WHEN u.role = 'business' THEN bp.logo_url
           WHEN u.role = 'influencer' THEN ip.avatar_url
           ELSE NULL
         END AS sender_avatar
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       LEFT JOIN business_profiles bp ON bp.user_id = u.id
       LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
       WHERE m.id = ?`,
      [insertResult.insertId]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Message sent successfully',
      data: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get total unread count for current user
 * GET /api/v1/messages/unread-count
 */
exports.getUnreadCount = async (req, res, next) => {
  try {
    const pool = getPool();
    const { id: userId, role } = req.user;

    let profileWhere = '';
    const params = [];

    if (role === 'business') {
      const [biz] = await pool.query('SELECT id FROM business_profiles WHERE user_id = ?', [userId]);
      if (biz.length === 0) return res.status(200).json({ status: 'success', data: { unread_count: 0 } });
      profileWhere = 'col.business_id = ?';
      params.push(biz[0].id);
    } else if (role === 'influencer') {
      const [inf] = await pool.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [userId]);
      if (inf.length === 0) return res.status(200).json({ status: 'success', data: { unread_count: 0 } });
      profileWhere = 'col.influencer_id = ?';
      params.push(inf[0].id);
    } else {
      return res.status(200).json({ status: 'success', data: { unread_count: 0 } });
    }

    const [rows] = await pool.query(
      `SELECT COUNT(*) AS unread_count
       FROM messages m
       JOIN collaborations col ON m.collaboration_id = col.id
       WHERE ${profileWhere}
         AND m.sender_id != ?
         AND m.is_read = FALSE`,
      [...params, userId]
    );

    return res.status(200).json({
      status: 'success',
      data: {
        unread_count: rows[0]?.unread_count || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
