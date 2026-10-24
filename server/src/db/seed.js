const bcrypt = require('bcryptjs');
const { getPool, initDbConnection } = require('../config/db');

async function seedDatabase() {
  console.log('[Seed] Starting database demo seeding...');
  await initDbConnection();
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Seed Subscription Plans
    console.log('[Seed] Seeding subscription plans...');
    await connection.query(`
      INSERT INTO subscription_plans (name, price_monthly, max_active_campaigns, perks_json)
      VALUES 
        ('Starter', 0.00, 2, '["Up to 2 active campaigns", "Standard creator discovery", "Community support"]'),
        ('Growth', 4500.00, 10, '["Up to 10 active campaigns", "Priority creator matching", "Verified business badge", "Detailed campaign insights"]'),
        ('Scale', 9500.00, 50, '["Unlimited active campaigns", "Dedicated account manager", "Custom contracts", "Top placement in discovery"]')
      ON DUPLICATE KEY UPDATE 
        price_monthly=VALUES(price_monthly), 
        max_active_campaigns=VALUES(max_active_campaigns),
        perks_json=VALUES(perks_json);
    `);

    // 2. Hash default passwords
    const adminPass = bcrypt.hashSync('Admin@1234', 10);
    const bizPass = bcrypt.hashSync('Business@1234', 10);
    const infPass = bcrypt.hashSync('Influencer@1234', 10);

    // 3. Seed Superadmin User
    console.log('[Seed] Seeding superadmin account (admin@vynora.pk)...');
    const [adminResult] = await connection.query(`
      INSERT INTO users (email, password_hash, role, status)
      VALUES ('admin@vynora.pk', ?, 'admin', 'active')
      ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);
    `, [adminPass]);
    const adminId = adminResult.insertId;

    // 4. Seed Business User & Profile
    console.log('[Seed] Seeding business account (business@vynora.pk)...');
    const [bizResult] = await connection.query(`
      INSERT INTO users (email, password_hash, role, status)
      VALUES ('business@vynora.pk', ?, 'business', 'active')
      ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);
    `, [bizPass]);
    const bizUserId = bizResult.insertId;

    await connection.query(`
      INSERT INTO business_profiles (user_id, company_name, contact_person, phone, category, city, bio, website)
      VALUES (?, 'Peshawar Heritage Silk', 'Tariq Mehmood', '+92 300 1234567', 'Fashion & Apparel', 'Peshawar', 'Authentic handmade traditional Peshawari silks, shawls, and contemporary ethnic apparel.', 'https://peshawarheritage.pk')
      ON DUPLICATE KEY UPDATE company_name=VALUES(company_name), city=VALUES(city);
    `, [bizUserId]);

    // Retrieve business profile ID
    const [[bizProfile]] = await connection.query('SELECT id FROM business_profiles WHERE user_id = ?', [bizUserId]);

    // 5. Seed Influencer User & Profile
    console.log('[Seed] Seeding influencer account (influencer@vynora.pk)...');
    const [infResult] = await connection.query(`
      INSERT INTO users (email, password_hash, role, status)
      VALUES ('influencer@vynora.pk', ?, 'influencer', 'active')
      ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);
    `, [infPass]);
    const infUserId = infResult.insertId;

    await connection.query(`
      INSERT INTO influencer_profiles (user_id, full_name, username, phone, city, niche, bio, min_rate, is_verified)
      VALUES (?, 'Fatima Khan', 'fatimacreates', '+92 312 9876543', 'Peshawar', 'Fashion & Lifestyle', 'KPK-based content creator sharing authentic local culture, modest style, and Northern food gems.', 15000.00, TRUE)
      ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), niche=VALUES(niche);
    `, [infUserId]);

    // Retrieve influencer profile ID
    const [[infProfile]] = await connection.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [infUserId]);

    // 6. Seed Influencer Social Links
    await connection.query(`
      INSERT INTO social_accounts (influencer_id, platform, profile_url, follower_count)
      VALUES 
        (?, 'instagram', 'https://instagram.com/fatimacreates', 24500),
        (?, 'tiktok', 'https://tiktok.com/@fatimacreates', 48200)
      ON DUPLICATE KEY UPDATE follower_count=VALUES(follower_count);
    `, [infProfile.id, infProfile.id]);

    // 6b. Seed 2nd Creator: Ahmed Gul (Islamabad)
    console.log('[Seed] Seeding 2nd influencer (ahmed@vynora.pk)...');
    const [ahmedResult] = await connection.query(`
      INSERT INTO users (email, password_hash, role, status)
      VALUES ('ahmed@vynora.pk', ?, 'influencer', 'active')
      ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);
    `, [infPass]);
    const ahmedUserId = ahmedResult.insertId;

    await connection.query(`
      INSERT INTO influencer_profiles (user_id, full_name, username, phone, city, niche, bio, min_rate, is_verified)
      VALUES (?, 'Ahmed Gul', 'ahmedshoots', '+92 333 4455667', 'Islamabad', 'Tech & Lifestyle', 'Cinematic creator & visual storyteller based in Islamabad/Rawalpindi. 4K gear and crisp vertical editing.', 18000.00, TRUE)
      ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), niche=VALUES(niche);
    `, [ahmedUserId]);

    const [[ahmedProfile]] = await connection.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [ahmedUserId]);
    await connection.query(`
      INSERT INTO social_accounts (influencer_id, platform, profile_url, follower_count)
      VALUES 
        (?, 'youtube', 'https://youtube.com/@ahmedshoots', 85000),
        (?, 'instagram', 'https://instagram.com/ahmedshoots', 32000)
      ON DUPLICATE KEY UPDATE follower_count=VALUES(follower_count);
    `, [ahmedProfile.id, ahmedProfile.id]);

    // 6c. Seed 3rd Creator: Zainab Malik (Lahore)
    console.log('[Seed] Seeding 3rd influencer (zainab@vynora.pk)...');
    const [zainabResult] = await connection.query(`
      INSERT INTO users (email, password_hash, role, status)
      VALUES ('zainab@vynora.pk', ?, 'influencer', 'active')
      ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id);
    `, [infPass]);
    const zainabUserId = zainabResult.insertId;

    await connection.query(`
      INSERT INTO influencer_profiles (user_id, full_name, username, phone, city, niche, bio, min_rate, is_verified)
      VALUES (?, 'Zainab Malik', 'zainabfooddiaries', '+92 321 8899001', 'Lahore', 'Food & Culinary', 'Food connoisseur exploring culinary traditions from Anarkali to Namak Mandi Peshawar.', 14000.00, TRUE)
      ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), niche=VALUES(niche);
    `, [zainabUserId]);

    const [[zainabProfile]] = await connection.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [zainabUserId]);
    await connection.query(`
      INSERT INTO social_accounts (influencer_id, platform, profile_url, follower_count)
      VALUES 
        (?, 'instagram', 'https://instagram.com/zainabfooddiaries', 54000),
        (?, 'tiktok', 'https://tiktok.com/@zainabfooddiaries', 91000)
      ON DUPLICATE KEY UPDATE follower_count=VALUES(follower_count);
    `, [zainabProfile.id, zainabProfile.id]);

    // 7. Seed Sample Campaign for Demo
    console.log('[Seed] Seeding sample campaign for Peshawar Heritage Silk...');
    const [campaignResult] = await connection.query(`
      INSERT INTO campaigns (business_id, title, description, target_platform, category, budget_per_influencer, required_influencers, deliverable_summary, deadline, status)
      VALUES (
        ?,
        'Peshawari Winter Silk Collection Showcase',
        'Looking for 2 engaging micro-influencers based in Peshawar/Islamabad to showcase our Winter Silk Shawls and Handwoven Kurtas. Authentic video format focusing on craftsmanship and styling.',
        'instagram',
        'Fashion & Apparel',
        15000.00,
        2,
        '1x High-Quality Reel (60s) + 2x Story Shares with Product Tag',
        DATE_ADD(CURDATE(), INTERVAL 14 DAY),
        'published'
      )
      ON DUPLICATE KEY UPDATE title=VALUES(title);
    `, [bizProfile.id]);

    await connection.commit();
    console.log('[Seed] Seeding completed successfully!');
  } catch (error) {
    await connection.rollback();
    console.error('[Seed] Seeding transaction failed:', error);
    process.exit(1);
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedDatabase().then(() => {
    console.log('[Seed] Seed script finished.');
    process.exit(0);
  });
}

module.exports = seedDatabase;
