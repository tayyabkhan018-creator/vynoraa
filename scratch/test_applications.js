const http = require('http');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        let parsed = body;
        try {
          parsed = JSON.parse(body);
        } catch (e) {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
        });
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

const mysql = require('../server/node_modules/mysql2/promise');

async function run() {
  console.log('--- STARTING PHASE 6 APPLICATION SYSTEM & CAPACITY LOCK TEST ---');

  // Reset campaign 3 state
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'vynora_db'
  });
  await conn.query('DELETE FROM collaborations WHERE campaign_id = 3');
  await conn.query('DELETE FROM campaign_applications WHERE campaign_id = 3');
  await conn.query("UPDATE campaigns SET accepted_influencers = 0, status = 'published' WHERE id = 3");
  await conn.end();
  console.log('✓ Reset campaign 3 state for clean test run.');

  // 1. Influencer login
  console.log('\n1. Logging in as Fatima Khan (Influencer)...');
  const infLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'influencer@vynora.pk', password: 'Influencer@1234' }
  );

  if (infLogin.status !== 200) {
    throw new Error('Influencer login failed: ' + JSON.stringify(infLogin.data));
  }

  const infCookie = infLogin.headers['set-cookie']
    ? infLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';
  console.log('✓ Influencer authenticated.');

  // 2. Check application status for Campaign 3
  console.log('\n2. Checking existing application status for Campaign 3...');
  const checkApp = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/applications/campaign/3/check',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Check status response:', checkApp.status, checkApp.data);

  // 3. Submit application to Campaign 3
  console.log('\n3. Applying to Campaign 3...');
  const applyRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/applications',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      campaign_id: 3,
      pitch_message: 'Hi Peshawar Heritage! I have 18k organic followers across Peshawar and KPK. I would love to film an authentic aesthetic reel showcasing the craftsmanship of your Peshawari chappals.',
      proposed_rate: 20000,
    }
  );

  console.log('Apply response status:', applyRes.status, applyRes.data);
  const applicationId = applyRes.data?.data?.applicationId;

  // 4. Test duplicate prevention
  console.log('\n4. Testing duplicate application prevention...');
  const dupRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/applications',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      campaign_id: 3,
      pitch_message: 'Duplicate attempt pitch',
      proposed_rate: 20000,
    }
  );
  console.log('Duplicate application response status:', dupRes.status, dupRes.data?.message);
  if (dupRes.status !== 409) {
    throw new Error('Expected 409 Conflict on duplicate apply, got ' + dupRes.status);
  }
  console.log('✓ Duplicate correctly prevented with 409 Conflict.');

  // 5. Influencer checks my-applications
  console.log('\n5. Influencer fetching my-applications...');
  const myApps = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/applications/my-applications',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Found', myApps.data?.data?.length, 'applications for influencer.');
  const submittedApp = myApps.data?.data?.find((a) => a.campaign_id === 3);
  console.log('Campaign 3 application details:', {
    id: submittedApp?.id,
    campaign: submittedApp?.campaign_title,
    proposed_rate: submittedApp?.proposed_rate,
    status: submittedApp?.application_status,
  });

  // 6. Business login
  console.log('\n6. Logging in as Peshawar Heritage Silk (Business)...');
  const bizLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'business@vynora.pk', password: 'Business@1234' }
  );

  const bizCookie = bizLogin.headers['set-cookie']
    ? bizLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';
  console.log('✓ Business authenticated.');

  // 7. Business views applicants for Campaign 3
  console.log('\n7. Business fetching applicants for Campaign 3...');
  const applicantsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/applications/campaign/3',
    method: 'GET',
    headers: { Cookie: bizCookie },
  });

  console.log('Campaign capacity:', {
    required: applicantsRes.data?.data?.campaign?.required_influencers,
    accepted: applicantsRes.data?.data?.campaign?.accepted_influencers,
  });
  console.log('Applicant count:', applicantsRes.data?.data?.applications?.length);
  const applicant = applicantsRes.data?.data?.applications[0];
  console.log('First applicant:', {
    name: applicant?.display_name,
    handle: applicant?.handle,
    rate: applicant?.proposed_rate,
    socials: applicant?.socials?.map((s) => `${s.platform}: ${s.followers_count}`),
  });

  // 8. Business accepts the proposal
  console.log('\n8. Business accepting application via atomic transaction...');
  const acceptRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/applications/${applicationId || applicant.id}/accept`,
    method: 'PATCH',
    headers: { Cookie: bizCookie },
  });
  console.log('Accept response:', acceptRes.status, acceptRes.data);

  if (acceptRes.status !== 200) {
    throw new Error('Accepting application failed: ' + JSON.stringify(acceptRes.data));
  }
  console.log('✓ Application accepted! Collaboration ID:', acceptRes.data?.data?.collaborationId);
  console.log('✓ New accepted count:', acceptRes.data?.data?.acceptedCount);

  // 10. Ahmed Gul (2nd Influencer) logs in and applies to Campaign 3
  console.log('\n10. Logging in as Ahmed Gul (2nd Influencer)...');
  const ahmedLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'ahmed@vynora.pk', password: 'Influencer@1234' }
  );

  const ahmedCookie = ahmedLogin.headers['set-cookie']
    ? ahmedLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';

  console.log('11. Ahmed applying for remaining slot in Campaign 3...');
  const ahmedApply = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/applications',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: ahmedCookie,
      },
    },
    {
      campaign_id: 3,
      pitch_message: 'Hi team, I create 4K cinematic reels in Islamabad and Peshawar. Would love to shoot this product!',
      proposed_rate: 20000,
    }
  );
  const ahmedAppId = ahmedApply.data?.data?.applicationId;
  console.log('Ahmed application submitted, ID:', ahmedAppId);

  // 12. Business accepts Ahmed's application -> Reaches 2/2 capacity!
  console.log('\n12. Business accepting Ahmed (Slot 2 of 2)...');
  const acceptAhmedRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/applications/${ahmedAppId}/accept`,
    method: 'PATCH',
    headers: { Cookie: bizCookie },
  });

  console.log('Accept Ahmed result:', acceptAhmedRes.data);
  console.log('✓ Campaign status auto-locked to:', acceptAhmedRes.data?.data?.campaignStatus);
  if (acceptAhmedRes.data?.data?.campaignStatus !== 'in_progress') {
    throw new Error('Expected campaignStatus to auto-transition to in_progress upon capacity lock!');
  }

  // 13. Zainab Malik (3rd Influencer) tries to apply to full campaign
  console.log('\n13. Logging in as Zainab Malik to test capacity locking barrier...');
  const zainabLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'zainab@vynora.pk', password: 'Influencer@1234' }
  );
  const zainabCookie = zainabLogin.headers['set-cookie']
    ? zainabLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';

  const zainabApply = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/applications',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: zainabCookie,
      },
    },
    {
      campaign_id: 3,
      pitch_message: 'Hi, I would love to cover this on my food & cultural tour page!',
      proposed_rate: 15000,
    }
  );

  console.log('Zainab apply response status:', zainabApply.status, zainabApply.data?.message);
  if (zainabApply.status !== 400) {
    throw new Error('Expected 400 when applying to full campaign, got ' + zainabApply.status);
  }
  console.log('✓ Full capacity barrier verified: New applicants strictly blocked when capacity is reached!');

  console.log('\n--- ALL PHASE 6 APPLICATION SYSTEM & CAPACITY LOCKING TESTS PASSED 100%! ---');
}

run().catch((err) => {
  console.error('Test Error:', err);
  process.exit(1);
});
