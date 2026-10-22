const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');

// Register a new user (Business or Influencer)
async function register(req, res) {
  const { email, password, role, ...profileData } = req.body;

  // 1. Basic validation
  if (!email || !password || !role) {
    return res.status(400).json({ status: 'error', message: 'Email, password, and role are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!['business', 'influencer'].includes(role)) {
    return res.status(400).json({ status: 'error', message: 'Invalid role. Public registration allows business or influencer only.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ status: 'error', message: 'Password must be at least 6 characters long.' });
  }

  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 2. Check duplicate email
    const [existing] = await connection.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ status: 'error', message: 'An account with this email already exists.' });
    }

    // 3. Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // 4. Insert user
    const [userResult] = await connection.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)',
      [cleanEmail, passwordHash, role, 'active']
    );
    const userId = userResult.insertId;

    // 5. Insert role-specific profile
    let profile = null;
    if (role === 'business') {
      const { company_name, contact_person, phone, category, city, bio, website } = profileData;
      if (!company_name || !contact_person || !phone || !category || !city) {
        await connection.rollback();
        return res.status(400).json({ status: 'error', message: 'Company name, contact person, phone, category, and city are required.' });
      }

      const [bizResult] = await connection.query(
        `INSERT INTO business_profiles (user_id, company_name, contact_person, phone, category, city, bio, website)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, company_name.trim(), contact_person.trim(), phone.trim(), category.trim(), city.trim(), bio || null, website || null]
      );

      profile = {
        id: bizResult.insertId,
        company_name: company_name.trim(),
        contact_person: contact_person.trim(),
        city: city.trim(),
        category: category.trim(),
      };
    } else if (role === 'influencer') {
      const { full_name, username, phone, city, niche, bio, min_rate } = profileData;
      if (!full_name || !username || !city || !niche) {
        await connection.rollback();
        return res.status(400).json({ status: 'error', message: 'Full name, username, city, and content niche are required.' });
      }

      // Check unique username
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const [existingUsername] = await connection.query('SELECT id FROM influencer_profiles WHERE username = ?', [cleanUsername]);
      if (existingUsername.length > 0) {
        await connection.rollback();
        return res.status(409).json({ status: 'error', message: 'This username is already taken. Please choose another.' });
      }

      const [infResult] = await connection.query(
        `INSERT INTO influencer_profiles (user_id, full_name, username, phone, city, niche, bio, min_rate)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, full_name.trim(), cleanUsername, phone || null, city.trim(), niche.trim(), bio || null, Number(min_rate) || 0.00]
      );

      profile = {
        id: infResult.insertId,
        full_name: full_name.trim(),
        username: cleanUsername,
        city: city.trim(),
        niche: niche.trim(),
      };
    }

    await connection.commit();

    // 6. Set auth cookie
    const userPayload = { id: userId, email: cleanEmail, role };
    setAuthCookie(res, userPayload);

    return res.status(201).json({
      status: 'success',
      message: 'Account registered successfully.',
      data: {
        user: {
          id: userId,
          email: cleanEmail,
          role,
          profile,
        },
      },
    });
  } catch (error) {
    await connection.rollback();
    console.error('[Auth Controller] Register error:', error);
    return res.status(500).json({ status: 'error', message: 'Registration failed due to server error.' });
  } finally {
    connection.release();
  }
}

// Login
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ status: 'error', message: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const pool = getPool();

  try {
    const [users] = await pool.query('SELECT id, email, password_hash, role, status FROM users WHERE email = ?', [cleanEmail]);
    if (users.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password.' });
    }

    const user = users[0];

    // Check account status
    if (user.status === 'suspended') {
      return res.status(403).json({ status: 'error', message: 'Your account has been suspended. Please contact platform administration.' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Invalid email or password.' });
    }

    // Load role profile
    let profile = null;
    if (user.role === 'business') {
      const [biz] = await pool.query('SELECT id, company_name, contact_person, city, category, logo_url FROM business_profiles WHERE user_id = ?', [user.id]);
      if (biz.length > 0) profile = biz[0];
    } else if (user.role === 'influencer') {
      const [inf] = await pool.query('SELECT id, full_name, username, city, niche, avatar_url, is_verified FROM influencer_profiles WHERE user_id = ?', [user.id]);
      if (inf.length > 0) profile = inf[0];
    }

    // Set HttpOnly cookie
    setAuthCookie(res, { id: user.id, role: user.role, email: user.email });

    return res.status(200).json({
      status: 'success',
      message: 'Login successful.',
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          profile,
        },
      },
    });
  } catch (error) {
    console.error('[Auth Controller] Login error:', error);
    return res.status(500).json({ status: 'error', message: 'Login failed due to server error.' });
  }
}

// Logout
function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.',
  });
}

// Get Current Authenticated User Context
async function getMe(req, res) {
  const pool = getPool();
  try {
    const [users] = await pool.query('SELECT id, email, role, status, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      clearAuthCookie(res);
      return res.status(404).json({ status: 'error', message: 'User not found.' });
    }

    const user = users[0];
    let profile = null;

    if (user.role === 'business') {
      const [biz] = await pool.query('SELECT id, company_name, contact_person, phone, city, category, bio, logo_url, website FROM business_profiles WHERE user_id = ?', [user.id]);
      if (biz.length > 0) profile = biz[0];
    } else if (user.role === 'influencer') {
      const [inf] = await pool.query('SELECT id, full_name, username, phone, city, niche, bio, avatar_url, min_rate, is_verified FROM influencer_profiles WHERE user_id = ?', [user.id]);
      if (inf.length > 0) {
        profile = inf[0];
        // Load socials
        const [socials] = await pool.query('SELECT id, platform, profile_url, follower_count FROM social_accounts WHERE influencer_id = ?', [profile.id]);
        profile.socials = socials;
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        user: {
          ...user,
          profile,
        },
      },
    });
  } catch (error) {
    console.error('[Auth Controller] Me error:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to retrieve user profile.' });
  }
}

// Update Password
async function updatePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ status: 'error', message: 'Current password and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ status: 'error', message: 'New password must be at least 6 characters long.' });
  }

  const pool = getPool();
  try {
    const [users] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ status: 'error', message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, users[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    return res.status(200).json({ status: 'success', message: 'Password updated successfully.' });
  } catch (error) {
    console.error('[Auth Controller] Update password error:', error);
    return res.status(500).json({ status: 'error', message: 'Password update failed.' });
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updatePassword,
};
