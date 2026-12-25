const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const { setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { getActiveSubscription } = require('../utils/subscription');
const { passwordProblem } = require('../utils/password');
const google = require('../utils/google');

const GOOGLE_FAILED_MESSAGE = 'Google could not confirm this sign in. Please try again.';

// For businesses: has the monthly registration fee been paid? (null for other roles)
async function subscriptionActive(pool, user) {
  if (user.role !== 'business') return null;
  return Boolean(await getActiveSubscription(pool, user.id));
}

// Set the session cookie and reply with the user and their role profile
async function sendSignedIn(res, pool, user) {
  let profile = null;
  if (user.role === 'business') {
    const [biz] = await pool.query('SELECT id, company_name, contact_person, city, category, logo_url FROM business_profiles WHERE user_id = ?', [user.id]);
    if (biz.length > 0) profile = biz[0];
  } else if (user.role === 'influencer') {
    const [inf] = await pool.query('SELECT id, full_name, username, city, niche, avatar_url, is_verified FROM influencer_profiles WHERE user_id = ?', [user.id]);
    if (inf.length > 0) profile = inf[0];
  }
  const subscription = await subscriptionActive(pool, user);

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
        subscription_active: subscription,
      },
    },
  });
}

// Register a new user (Business or Influencer).
// Send either an email and password, or a google_credential in place of both.
async function register(req, res) {
  const { email, password, google_credential: googleCredential, role, ...profileData } = req.body;

  // 1. Basic validation
  if (!['business', 'influencer'].includes(role)) {
    return res.status(400).json({ status: 'error', message: 'Invalid role. Public registration allows business or influencer only.' });
  }

  let googleAccount = null;
  if (googleCredential) {
    googleAccount = await google.verifyGoogleCredential(googleCredential);
    if (!googleAccount) {
      return res.status(401).json({ status: 'error', message: GOOGLE_FAILED_MESSAGE });
    }
  } else {
    if (typeof email !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ status: 'error', message: 'Email, password, and role are required.' });
    }
    const problem = passwordProblem(password, role);
    if (problem) {
      return res.status(400).json({ status: 'error', message: problem });
    }
  }
  const cleanEmail = googleAccount ? googleAccount.email : email.trim().toLowerCase();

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

    // 3. Hash password. Google accounts get a random one nobody knows; "Forgot password" can replace it.
    const passwordHash = await bcrypt.hash(googleAccount ? crypto.randomBytes(32).toString('hex') : password, 10);

    // 4. Insert user
    const [userResult] = await connection.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)',
      [cleanEmail, passwordHash, role, 'active']
    );
    const userId = userResult.insertId;
    if (googleAccount) {
      await connection.query('UPDATE users SET google_sub = ? WHERE id = ?', [googleAccount.sub, userId]);
    }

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
          subscription_active: role === 'business' ? false : null,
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

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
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

    return await sendSignedIn(res, pool, user);
  } catch (error) {
    console.error('[Auth Controller] Login error:', error);
    return res.status(500).json({ status: 'error', message: 'Login failed due to server error.' });
  }
}

// The Google client ID is public. The sign in page needs it to draw the button.
function getGoogleConfig(req, res) {
  return res.status(200).json({ status: 'success', data: { client_id: google.getGoogleClientId() } });
}

// Sign in with Google.
// Replies with the user, or with what the page must ask for next: 'password' or 'profile'.
async function googleSignIn(req, res) {
  const { credential, password } = req.body;

  try {
    const account = await google.verifyGoogleCredential(credential);
    if (!account) {
      return res.status(401).json({ status: 'error', message: GOOGLE_FAILED_MESSAGE });
    }

    const pool = getPool();
    const [users] = await pool.query(
      'SELECT id, email, password_hash, role, status, google_sub FROM users WHERE google_sub = ? OR email = ?',
      [account.sub, account.email]
    );
    const linkedUser = users.find((candidate) => candidate.google_sub === account.sub);
    const user = linkedUser || users[0];

    if (!user) {
      return res.status(200).json({
        status: 'success',
        data: { next: 'profile', email: account.email, name: account.name },
      });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ status: 'error', message: 'Your account has been suspended. Please contact platform administration.' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ status: 'error', message: 'Admin accounts sign in with an email and password.' });
    }

    if (!linkedUser) {
      if (user.google_sub) {
        return res.status(409).json({ status: 'error', message: 'This email is already connected to a different Google account.' });
      }
      // Sign up does not verify emails, so someone else may have registered this address.
      // Asking for the password once stops them sharing the account with its real owner.
      if (!password) {
        return res.status(200).json({ status: 'success', data: { next: 'password', email: account.email } });
      }
      if (typeof password !== 'string' || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ status: 'error', message: 'Invalid email or password.' });
      }
      await pool.query('UPDATE users SET google_sub = ? WHERE id = ?', [account.sub, user.id]);
    }

    return await sendSignedIn(res, pool, user);
  } catch (error) {
    console.error('[Auth Controller] Google sign in error:', error);
    return res.status(500).json({ status: 'error', message: 'Google sign in failed due to server error.' });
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
          subscription_active: await subscriptionActive(pool, user),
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

  const problem = passwordProblem(newPassword, req.user.role);
  if (problem) {
    return res.status(400).json({ status: 'error', message: problem });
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
  getGoogleConfig,
  googleSignIn,
  logout,
  getMe,
  updatePassword,
};
