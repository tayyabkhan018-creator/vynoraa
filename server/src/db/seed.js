const bcrypt = require('bcryptjs');
const { getPool, initDbConnection, dbConfig } = require('../config/db');
const { isLiveSite } = require('../config/environment');
const { ensureBusinessPlan } = require('./businessPlan');

async function seedDatabase() {
  // The sample accounts have passwords that are public in the repository
  if (isLiveSite() || !['localhost', '127.0.0.1', '::1'].includes(dbConfig.host)) {
    console.error('[Seed] Stopped: sample data is only for a local database. Use "npm run db:setup" on a live site.');
    process.exit(1);
  }

  console.log('[Seed] Starting complete VYNORA database demo seeding...');
  await initDbConnection();
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Seed Subscription Plan: single monthly business registration (PKR 3,000 / month)
    console.log('[Seed] Seeding business registration plan...');
    await ensureBusinessPlan(connection);

    // Remove the old Starter/Growth/Scale tiers (move any subscriptions onto the new plan first)
    const [[businessPlan]] = await connection.query("SELECT id FROM subscription_plans WHERE name = 'Business Monthly'");
    await connection.query(
      "UPDATE business_subscriptions SET plan_id = ? WHERE plan_id IN (SELECT id FROM subscription_plans WHERE name IN ('Starter','Growth','Scale'))",
      [businessPlan.id]
    );
    await connection.query("DELETE FROM subscription_plans WHERE name IN ('Starter','Growth','Scale')");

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

    const [[bizProfile]] = await connection.query('SELECT id FROM business_profiles WHERE user_id = ?', [bizUserId]);

    // 5. Seed Business Active Subscription (paid registration, 30 days)
    console.log('[Seed] Seeding active monthly subscription for business...');
    const growthPlan = businessPlan;
    if (growthPlan) {
      await connection.query(
        "UPDATE business_subscriptions SET status = 'cancelled' WHERE business_id = ? AND status = 'active'",
        [bizProfile.id]
      );
      await connection.query(`
        INSERT INTO business_subscriptions (business_id, plan_id, status, starts_at, expires_at)
        VALUES (?, ?, 'active', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))
        ON DUPLICATE KEY UPDATE status=VALUES(status);
      `, [bizProfile.id, growthPlan.id]);
    }

    // 6. Seed Influencer 1: Fatima Khan (Peshawar)
    console.log('[Seed] Seeding 1st influencer (influencer@vynora.pk)...');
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

    const [[infProfile]] = await connection.query('SELECT id FROM influencer_profiles WHERE user_id = ?', [infUserId]);

    await connection.query(`
      INSERT INTO social_accounts (influencer_id, platform, profile_url, follower_count)
      VALUES 
        (?, 'instagram', 'https://instagram.com/fatimacreates', 24500),
        (?, 'tiktok', 'https://tiktok.com/@fatimacreates', 48200)
      ON DUPLICATE KEY UPDATE follower_count=VALUES(follower_count);
    `, [infProfile.id, infProfile.id]);

    // 7. Seed Influencer 2: Ahmed Gul (Islamabad)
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

    // 8. Seed Influencer 3: Zainab Malik (Lahore)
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

    // 9. Seed Campaigns
    console.log('[Seed] Seeding realistic demo campaigns...');

    // Campaign 1: Winter Silk Collection (In Progress)
    await connection.query(`
      INSERT INTO campaigns (business_id, title, description, target_platform, category, budget_per_influencer, required_influencers, accepted_influencers, deliverable_summary, deadline, status)
      VALUES (
        ?,
        'Peshawari Winter Silk Collection Showcase',
        'Looking for engaging micro-influencers based in Peshawar/Islamabad to showcase our Winter Silk Shawls and Handwoven Kurtas. Authentic video format focusing on craftsmanship and styling.',
        'instagram',
        'Fashion & Apparel',
        18000.00,
        2,
        2,
        '1x High-Quality Reel (60s) + 2x Story Shares with Product Tag',
        DATE_ADD(CURDATE(), INTERVAL 14 DAY),
        'in_progress'
      )
      ON DUPLICATE KEY UPDATE title=VALUES(title);
    `, [bizProfile.id]);

    const [[camp1]] = await connection.query(
      "SELECT id FROM campaigns WHERE business_id = ? AND title LIKE '%Winter Silk%' LIMIT 1",
      [bizProfile.id]
    );

    // Campaign 2: Leather Sandals Promo (Published & Open for Pitches)
    await connection.query(`
      INSERT INTO campaigns (business_id, title, description, target_platform, category, budget_per_influencer, required_influencers, accepted_influencers, deliverable_summary, deadline, status)
      VALUES (
        ?,
        'Khyber Artisan Handcrafted Leather Chappal Promo',
        'Seeking creators to review and unbox authentic handmade Norozi and Kaptaan chappals crafted in Namak Mandi, Peshawar.',
        'tiktok',
        'Footwear & Leather',
        15000.00,
        3,
        0,
        '1x TikTok Unboxing Video (45s) + 1x Styling Carousel',
        DATE_ADD(CURDATE(), INTERVAL 25 DAY),
        'published'
      )
      ON DUPLICATE KEY UPDATE title=VALUES(title);
    `, [bizProfile.id]);

    const [[camp2]] = await connection.query(
      "SELECT id FROM campaigns WHERE business_id = ? AND title LIKE '%Handcrafted Leather%' LIMIT 1",
      [bizProfile.id]
    );

    // Campaign 3: Traditional Festive Khussa (Completed & Settled)
    await connection.query(`
      INSERT INTO campaigns (business_id, title, description, target_platform, category, budget_per_influencer, required_influencers, accepted_influencers, deliverable_summary, deadline, status)
      VALUES (
        ?,
        'Traditional Peshawari Festive Collection 2026',
        'Concluded campaign celebrating traditional Eid footwear and shawls across KPK and Punjab.',
        'instagram',
        'Fashion & Apparel',
        22000.00,
        1,
        1,
        '1x Cinematic Reel + 3x Instagram Stories',
        DATE_SUB(CURDATE(), INTERVAL 5 DAY),
        'completed'
      )
      ON DUPLICATE KEY UPDATE title=VALUES(title);
    `, [bizProfile.id]);

    const [[camp3]] = await connection.query(
      "SELECT id FROM campaigns WHERE business_id = ? AND title LIKE '%Festive Collection%' LIMIT 1",
      [bizProfile.id]
    );

    // 10. Seed Applications & Collaborations for Campaign 1 (Winter Silk)
    if (camp1) {
      // Fatima -> Accepted -> Collaboration (submitted status)
      await connection.query(`
        INSERT INTO campaign_applications (campaign_id, influencer_id, pitch_message, proposed_rate, status)
        VALUES (?, ?, 'I would love to style the Winter Silk Shawls with traditional outfits in historic Qissa Khwani!', 18000.00, 'accepted')
        ON DUPLICATE KEY UPDATE status=VALUES(status);
      `, [camp1.id, infProfile.id]);

      const [[fatimaApp1]] = await connection.query(
        'SELECT id FROM campaign_applications WHERE campaign_id = ? AND influencer_id = ?',
        [camp1.id, infProfile.id]
      );

      if (fatimaApp1) {
        await connection.query(`
          INSERT INTO collaborations (application_id, campaign_id, influencer_id, business_id, agreed_rate, status, due_date)
          VALUES (?, ?, ?, ?, 18000.00, 'submitted', DATE_ADD(CURDATE(), INTERVAL 10 DAY))
          ON DUPLICATE KEY UPDATE status=VALUES(status);
        `, [fatimaApp1.id, camp1.id, infProfile.id, bizProfile.id]);

        const [[collab1]] = await connection.query(
          'SELECT id FROM collaborations WHERE application_id = ?',
          [fatimaApp1.id]
        );

        if (collab1) {
          await connection.query(`
            INSERT INTO deliverables (collaboration_id, submission_url, proof_image_url, notes, submitted_at)
            VALUES (
              ?,
              'https://instagram.com/reel/DE_peshawari_winter_silk_styling',
              'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
              'Here is the published 60s styling reel! Highlighted the craftsmanship and silk drape. Already reached 15.2k views in 12 hours.',
              NOW()
            )
            ON DUPLICATE KEY UPDATE submission_url=VALUES(submission_url);
          `, [collab1.id]);

          // Seed Direct Messages
          await connection.query(`
            INSERT INTO messages (collaboration_id, sender_id, message_text, is_read, created_at)
            VALUES
              (?, ?, 'Hi team! The winter silk shawls arrived at University Town today. The handwoven patterns are breathtaking!', TRUE, DATE_SUB(NOW(), INTERVAL 2 DAY)),
              (?, ?, 'Assalam-o-Alaikum Fatima! Delighted they reached safely. Feel free to style them with traditional jewelry as discussed!', TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY)),
              (?, ?, 'Reel has been filmed and published! Link submitted in deliverables. Hope you love the aesthetic!', FALSE, DATE_SUB(NOW(), INTERVAL 4 HOUR));
          `, [
            collab1.id, infUserId,
            collab1.id, bizUserId,
            collab1.id, infUserId
          ]);
        }
      }

      // Ahmed -> Accepted -> Collaboration (in_progress)
      await connection.query(`
        INSERT INTO campaign_applications (campaign_id, influencer_id, pitch_message, proposed_rate, status)
        VALUES (?, ?, 'Can produce 4K cinematic b-roll showcasing the weave and textures under natural lighting in Islamabad.', 18000.00, 'accepted')
        ON DUPLICATE KEY UPDATE status=VALUES(status);
      `, [camp1.id, ahmedProfile.id]);

      const [[ahmedApp1]] = await connection.query(
        'SELECT id FROM campaign_applications WHERE campaign_id = ? AND influencer_id = ?',
        [camp1.id, ahmedProfile.id]
      );

      if (ahmedApp1) {
        await connection.query(`
          INSERT INTO collaborations (application_id, campaign_id, influencer_id, business_id, agreed_rate, status, due_date)
          VALUES (?, ?, ?, ?, 18000.00, 'in_progress', DATE_ADD(CURDATE(), INTERVAL 12 DAY))
          ON DUPLICATE KEY UPDATE status=VALUES(status);
        `, [ahmedApp1.id, camp1.id, ahmedProfile.id, bizProfile.id]);
      }
    }

    // 11. Seed Applications for Campaign 2 (Leather Promo)
    if (camp2) {
      // Zainab -> Pending pitch
      await connection.query(`
        INSERT INTO campaign_applications (campaign_id, influencer_id, pitch_message, proposed_rate, status)
        VALUES (?, ?, 'Would love to do an unboxing reel comparing authentic Peshawari craftsmanship with modern footwear trends.', 15000.00, 'pending')
        ON DUPLICATE KEY UPDATE status=VALUES(status);
      `, [camp2.id, zainabProfile.id]);
    }

    // 12. Seed Completed Collaboration for Campaign 3 (Festive Khussa)
    if (camp3) {
      await connection.query(`
        INSERT INTO campaign_applications (campaign_id, influencer_id, pitch_message, proposed_rate, status)
        VALUES (?, ?, 'Celebrated Peshawari artisanal heritage for Eid festival.', 22000.00, 'accepted')
        ON DUPLICATE KEY UPDATE status=VALUES(status);
      `, [camp3.id, infProfile.id]);

      const [[fatimaApp3]] = await connection.query(
        'SELECT id FROM campaign_applications WHERE campaign_id = ? AND influencer_id = ?',
        [camp3.id, infProfile.id]
      );

      if (fatimaApp3) {
        await connection.query(`
          INSERT INTO collaborations (application_id, campaign_id, influencer_id, business_id, agreed_rate, status, due_date, completed_at)
          VALUES (?, ?, ?, ?, 22000.00, 'completed', DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY))
          ON DUPLICATE KEY UPDATE status=VALUES(status);
        `, [fatimaApp3.id, camp3.id, infProfile.id, bizProfile.id]);

        const [[collab3]] = await connection.query(
          'SELECT id FROM collaborations WHERE application_id = ?',
          [fatimaApp3.id]
        );

        if (collab3) {
          await connection.query(`
            INSERT INTO deliverables (collaboration_id, submission_url, notes, business_feedback, submitted_at, reviewed_at)
            VALUES (
              ?,
              'https://instagram.com/reel/festive_collection_peshawar',
              'Completed reel highlighting festive footwear with 28k organic reach!',
              'Exceptional quality and engagement! Approved with full payment release.',
              DATE_SUB(NOW(), INTERVAL 4 DAY),
              DATE_SUB(NOW(), INTERVAL 3 DAY)
            )
            ON DUPLICATE KEY UPDATE submission_url=VALUES(submission_url);
          `, [collab3.id]);
        }
      }
    }

    // 13. Seed Payments Ledger (Simulated JazzCash & EasyPaisa)
    console.log('[Seed] Seeding simulated payments and escrow transactions...');
    const [seededCollabs] = await connection.query('SELECT id FROM collaborations ORDER BY id ASC LIMIT 3');
    const c1Id = seededCollabs[0]?.id || null;
    const c2Id = seededCollabs[1]?.id || null;
    const c3Id = seededCollabs[2]?.id || null;

    await connection.query(`
      INSERT INTO payments (user_id, collaboration_id, amount, type, status, payment_method, reference_id, created_at)
      VALUES
        (?, NULL, 3000.00, 'subscription_fee', 'successful', 'JazzCash', 'TXN-JC-261024-10291', DATE_SUB(NOW(), INTERVAL 15 DAY)),
        (?, ?, 18000.00, 'escrow_hold', 'successful', 'JazzCash', 'TXN-JC-261024-81923', DATE_SUB(NOW(), INTERVAL 5 DAY)),
        (?, ?, 18000.00, 'escrow_hold', 'successful', 'EasyPaisa', 'TXN-EP-261024-81924', DATE_SUB(NOW(), INTERVAL 3 DAY)),
        (?, ?, 22000.00, 'escrow_hold', 'successful', 'JazzCash', 'TXN-JC-261024-71239', DATE_SUB(NOW(), INTERVAL 7 DAY)),
        (?, ?, 22000.00, 'escrow_release', 'successful', 'JazzCash', 'TXN-JC-261024-71240', DATE_SUB(NOW(), INTERVAL 3 DAY))
      ON DUPLICATE KEY UPDATE status=VALUES(status);
    `, [bizUserId, bizUserId, c1Id, bizUserId, c2Id, bizUserId, c3Id, infUserId, c3Id]);

    // 14. Seed Admin Audit Logs
    console.log('[Seed] Seeding admin audit logs...');
    await connection.query(`
      INSERT INTO admin_audit_logs (admin_id, action, target_id, details, created_at)
      VALUES
        (?, 'SUBSCRIPTION_ACTIVATION', 1, 'Brand Peshawar Heritage Silk paid the PKR 3,000 monthly business registration.', DATE_SUB(NOW(), INTERVAL 15 DAY)),
        (?, 'USER_VERIFICATION', ?, 'Creator Fatima Khan verified upon Khyber identity audit.', DATE_SUB(NOW(), INTERVAL 10 DAY)),
        (?, 'CAMPAIGN_APPROVED', 1, 'Superadmin reviewed Winter Silk campaign for advertising compliance.', DATE_SUB(NOW(), INTERVAL 8 DAY))
      ON DUPLICATE KEY UPDATE action=VALUES(action);
    `, [adminId, adminId, infUserId, adminId]);

    await connection.commit();
    console.log('[Seed] All demo data, accounts, campaigns, and payments seeded successfully!');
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
