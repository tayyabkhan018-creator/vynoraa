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

async function run() {
  console.log('=== STARTING PHASE 9 ROLE DASHBOARDS & DYNAMIC METRICS TEST ===\n');

  // 1. Superadmin login
  console.log('1. Logging in as Superadmin (admin@vynora.pk)...');
  const adminLogin = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'admin@vynora.pk', password: 'Admin@1234' }
  );

  const adminCookie = adminLogin.headers['set-cookie']
    ? adminLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';
  console.log('✓ Superadmin authenticated.');

  // 2. Fetch Superadmin Platform Stats
  console.log('\n2. Fetching Platform-wide aggregated stats (Superadmin)...');
  const statsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/admin/stats',
    method: 'GET',
    headers: { Cookie: adminCookie },
  });
  console.log('Admin stats response status:', statsRes.status);
  console.log('Platform KPIs:', {
    users: statsRes.data?.data?.users,
    campaigns: statsRes.data?.data?.campaigns,
    collaborations: statsRes.data?.data?.collaborations,
    deliverables: statsRes.data?.data?.deliverables,
    recentUsersCount: statsRes.data?.data?.recentUsers?.length,
  });

  if (statsRes.status !== 200 || !statsRes.data?.data?.users?.total) {
    throw new Error('Failed to fetch platform metrics');
  }
  console.log('✓ Platform metrics aggregated successfully.');

  // 3. Superadmin fetches Users Directory
  console.log('\n3. Fetching users moderation list (Superadmin)...');
  const usersRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/admin/users',
    method: 'GET',
    headers: { Cookie: adminCookie },
  });
  console.log('Users found:', usersRes.data?.data?.length);
  const sampleUser = usersRes.data?.data?.find((u) => u.email === 'zainab@vynora.pk');
  console.log('Sample user for moderation:', {
    id: sampleUser?.id,
    email: sampleUser?.email,
    role: sampleUser?.role,
    status: sampleUser?.status,
  });

  // 4. Superadmin toggles user status: Suspend Zainab
  console.log('\n4. Testing user moderation: Suspending Zainab...');
  const suspendRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/admin/users/${sampleUser.id}/toggle-status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie },
  });
  console.log('Suspend result:', suspendRes.status, suspendRes.data?.message);
  if (suspendRes.data?.data?.newStatus !== 'suspended') {
    throw new Error('Expected newStatus to be suspended');
  }
  console.log('✓ User successfully suspended.');

  // 5. Superadmin reactivates Zainab
  console.log('\n5. Testing user moderation: Reactivating Zainab...');
  const reactivateRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/admin/users/${sampleUser.id}/toggle-status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie },
  });
  console.log('Reactivate result:', reactivateRes.status, reactivateRes.data?.message);
  if (reactivateRes.data?.data?.newStatus !== 'active') {
    throw new Error('Expected newStatus to be active');
  }
  console.log('✓ User successfully reactivated.');

  // 6. Business login & dynamic dashboard stats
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

  console.log('7. Fetching Business Dashboard Dynamic Metrics...');
  const bizStatsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/campaigns/business/stats',
    method: 'GET',
    headers: { Cookie: bizCookie },
  });
  console.log('Business stats status:', bizStatsRes.status);
  console.log('Business KPIs:', bizStatsRes.data?.data?.metrics);
  console.log('Recent applicants:', bizStatsRes.data?.data?.recentApplicants?.length);
  console.log('Active collaborations:', bizStatsRes.data?.data?.activeCollaborations?.length);
  if (bizStatsRes.status !== 200) {
    throw new Error('Failed to fetch business stats');
  }
  console.log('✓ Business dynamic metrics verified.');

  // 8. Influencer login & dynamic dashboard stats
  console.log('\n8. Logging in as Fatima Khan (Influencer)...');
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
  const infCookie = infLogin.headers['set-cookie']
    ? infLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';

  console.log('9. Fetching Influencer Dashboard Dynamic Metrics...');
  const infStatsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/applications/influencer/stats',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Influencer stats status:', infStatsRes.status);
  console.log('Influencer KPIs:', infStatsRes.data?.data?.metrics);
  console.log('Recommended open campaigns:', infStatsRes.data?.data?.recommendedCampaigns?.length);
  if (infStatsRes.status !== 200) {
    throw new Error('Failed to fetch influencer stats');
  }
  console.log('✓ Influencer dynamic metrics verified.');

  // 10. Role security check: Influencer cannot access Superadmin endpoints
  console.log('\n10. Testing RBAC: Influencer attempting to access admin stats...');
  const forbiddenRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/admin/stats',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Forbidden access status:', forbiddenRes.status, forbiddenRes.data?.message);
  if (forbiddenRes.status !== 403) {
    throw new Error('Expected 403 Forbidden for non-admin on /admin/stats');
  }
  console.log('✓ Non-admin strictly blocked from admin stats with 403 Forbidden.');

  console.log('\n=== ALL PHASE 9 ROLE DASHBOARDS & DYNAMIC METRICS TESTS PASSED 100%! ===');
}

run().catch((err) => {
  console.error('Test Error:', err);
  process.exit(1);
});
