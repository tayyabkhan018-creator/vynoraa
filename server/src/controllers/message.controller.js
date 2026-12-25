const { getPool } = require('../config/db');
const { findContactDetails } = require('../utils/contactDetails');

// Messages of one thread with their sender details. `table` and `where` are fixed strings, never user input.
async function findMessages(pool, table, where, params) {
  const [messages] = await pool.query(
    `SELECT
       m.id,
       m.sender_id,
       m.message_text,
       m.is_read,
       m.created_at,
       u.role AS sender_role,
       CASE
         WHEN u.role = 'business' THEN bp.company_name
         WHEN u.role = 'influencer' THEN ip.full_name
         ELSE 'VYNORA Admin'
       END AS sender_name,
       CASE
         WHEN u.role = 'business' THEN bp.logo_url
         WHEN u.role = 'influencer' THEN ip.avatar_url
         ELSE NULL
       END AS sender_avatar
     FROM ${table} m
     JOIN users u ON m.sender_id = u.id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
     WHERE ${where}
     ORDER BY m.created_at ASC, m.id ASC`,
    params
  );
  return messages;
}

// Returns what is wrong with a new message, or null when it can be sent
function messageProblem(text) {
  if (typeof text !== 'string' || !text.trim()) return 'Message text cannot be empty';
  if (text.length > 4000) return 'Message exceeds maximum length of 4000 characters';
  return null;
}

const BLOCKED_REASONS = {
  phone: 'Phone numbers',
  email: 'Email addresses',
  'phone,email': 'Phone numbers and email addresses',
};

// Finds contact details in a new contract message, also when they are split over the sender's last few messages.
// Returns { reason, text } or null.
async function findSharedContact(pool, collaborationId, senderId, text) {
  const reason = findContactDetails(text).join(',');
  if (reason) return { reason, text };

  const [recent] = await pool.query(
    `SELECT message_text FROM messages
     WHERE collaboration_id = ? AND sender_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 DAY)
     ORDER BY id DESC LIMIT 12`,
    [collaborationId, senderId]
  );
  // Add earlier messages one at a time, so the admin sees only the ones that make up the number
  let joined = text;
  for (const { message_text: earlier } of recent) {
    // Contact details already in one earlier message are not something this message shares
    if (findContactDetails(earlier).length > 0) break;
    joined = `${earlier}\n${joined}`;
    const joinedReason = findContactDetails(joined).join(',');
    if (joinedReason) return { reason: joinedReason, text: joined };
  }
  return null;
}

// The brand or creator a support thread belongs to. Admins can open any thread, everyone else only their own.
async function findSupportParticipant(pool, threadUserId, viewer) {
  if (viewer.role !== 'admin' && Number(threadUserId) !== viewer.id) return null;
  const [rows] = await pool.query(
    `SELECT u.id AS user_id, u.role, u.email,
            COALESCE(bp.company_name, ip.full_name) AS name,
            COALESCE(bp.logo_url, ip.avatar_url) AS avatar_url
     FROM users u
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
     WHERE u.id = ? AND u.role != 'admin'`,
    [threadUserId]
  );
  return rows[0] || null;
}

// Support threads that already have messages: all of them for an admin, or the user's own
async function findSupportConversations(pool, viewer) {
  const isAdmin = viewer.role === 'admin';
  const [rows] = await pool.query(
    `SELECT u.id AS user_id, u.role, u.email,
            COALESCE(bp.company_name, ip.full_name) AS name,
            COALESCE(bp.logo_url, ip.avatar_url) AS avatar_url,
            latest.message_text AS last_message_text,
            latest.created_at AS last_message_time,
            threads.unread_count
     FROM (
       SELECT user_id, MAX(id) AS last_id,
              SUM(is_read = FALSE AND ${isAdmin ? 'sender_id = user_id' : 'sender_id != user_id'}) AS unread_count
       FROM support_messages
       ${isAdmin ? '' : 'WHERE user_id = ?'}
       GROUP BY user_id
     ) threads
     JOIN support_messages latest ON latest.id = threads.last_id
     JOIN users u ON u.id = threads.user_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     LEFT JOIN influencer_profiles ip ON ip.user_id = u.id`,
    isAdmin ? [] : [viewer.id]
  );
  return rows.map((row) => ({ ...row, kind: 'support', unread_count: Number(row.unread_count) }));
}

async function countUnreadSupport(pool, viewer) {
  const [rows] = await pool.query(
    viewer.role === 'admin'
      ? 'SELECT COUNT(*) AS total FROM support_messages WHERE sender_id = user_id AND is_read = FALSE'
      : 'SELECT COUNT(*) AS total FROM support_messages WHERE user_id = ? AND sender_id != user_id AND is_read = FALSE',
    viewer.role === 'admin' ? [] : [viewer.id]
  );
  return rows[0].total;
}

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

    const conversations = [
      ...rows.map((row) => ({
        ...row,
        kind: 'collaboration',
        // Admins only look in on these threads, so nothing in them is waiting for an admin
        unread_count: role === 'admin' ? 0 : row.unread_count,
      })),
      ...(await findSupportConversations(pool, req.user)),
    ].sort((a, b) => new Date(b.last_message_time || 0) - new Date(a.last_message_time || 0));

    return res.status(200).json({
      status: 'success',
      data: conversations,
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

    // Mark messages sent by the other party as read. An admin looking in must not do this for them.
    if (role !== 'admin') {
      await pool.query(
        `UPDATE messages
         SET is_read = TRUE
         WHERE collaboration_id = ? AND sender_id != ? AND is_read = FALSE`,
        [collaborationId, userId]
      );
    }

    const messages = await findMessages(pool, 'messages', 'm.collaboration_id = ?', [collaborationId]);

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

    const problem = messageProblem(message_text);
    if (problem) {
      return res.status(400).json({ status: 'error', message: problem });
    }

    const collab = await verifyCollaborationParticipant(pool, collaborationId, userId, role);
    if (!collab) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to send messages for this collaboration',
      });
    }

    // Brands and creators must keep their contact on the platform, admins may share details
    const shared =
      role === 'admin' ? null : await findSharedContact(pool, collaborationId, userId, message_text.trim());
    if (shared) {
      await pool.query(
        'INSERT INTO blocked_messages (collaboration_id, sender_id, reason, message_text) VALUES (?, ?, ?, ?)',
        [collaborationId, userId, shared.reason, shared.text]
      );
      return res.status(422).json({
        status: 'error',
        message: `${BLOCKED_REASONS[shared.reason]} can't be shared in chat. The VYNORA admins have been notified.`,
      });
    }

    const [insertResult] = await pool.query(
      `INSERT INTO messages (collaboration_id, sender_id, message_text, is_read)
       VALUES (?, ?, ?, FALSE)`,
      [collaborationId, userId, message_text.trim()]
    );

    const [message] = await findMessages(pool, 'messages', 'm.id = ?', [insertResult.insertId]);

    return res.status(201).json({
      status: 'success',
      message: 'Message sent successfully',
      data: message,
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
      const unread = await countUnreadSupport(pool, req.user);
      return res.status(200).json({ status: 'success', data: { unread_count: unread } });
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
        unread_count: rows[0].unread_count + (await countUnreadSupport(pool, req.user)),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get the support thread between a brand or creator and the admins
 * GET /api/v1/messages/support/:userId
 */
exports.getSupportMessages = async (req, res, next) => {
  try {
    const pool = getPool();
    const participant = await findSupportParticipant(pool, req.params.userId, req.user);
    if (!participant) {
      return res.status(404).json({ status: 'error', message: 'Conversation not found.' });
    }

    const fromOtherSide = req.user.role === 'admin' ? 'sender_id = user_id' : 'sender_id != user_id';
    await pool.query(
      `UPDATE support_messages SET is_read = TRUE WHERE user_id = ? AND ${fromOtherSide} AND is_read = FALSE`,
      [participant.user_id]
    );
    const messages = await findMessages(pool, 'support_messages', 'm.user_id = ?', [participant.user_id]);

    return res.status(200).json({ status: 'success', data: { participant, messages } });
  } catch (err) {
    next(err);
  }
};

/**
 * Send a message in a support thread
 * POST /api/v1/messages/support/:userId
 */
exports.sendSupportMessage = async (req, res, next) => {
  try {
    const { message_text } = req.body;
    const problem = messageProblem(message_text);
    if (problem) {
      return res.status(400).json({ status: 'error', message: problem });
    }

    const pool = getPool();
    const participant = await findSupportParticipant(pool, req.params.userId, req.user);
    if (!participant) {
      return res.status(404).json({ status: 'error', message: 'Conversation not found.' });
    }

    const [result] = await pool.query(
      'INSERT INTO support_messages (user_id, sender_id, message_text) VALUES (?, ?, ?)',
      [participant.user_id, req.user.id, message_text.trim()]
    );
    const [message] = await findMessages(pool, 'support_messages', 'm.id = ?', [result.insertId]);

    return res.status(201).json({ status: 'success', message: 'Message sent successfully', data: message });
  } catch (err) {
    next(err);
  }
};
