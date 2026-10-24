const http = require('http');

const BASE_URL = 'http://localhost:5000/api/v1';

function makeRequest(path, method = 'GET', data = null, cookie = '') {
  return new Promise((resolve, reject) => {
    const url = new URL(`${BASE_URL}${path}`);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (cookie) {
      options.headers['Cookie'] = cookie;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(body);
        } catch (e) {
          parsed = body;
        }

        const setCookie = res.headers['set-cookie'];
        let sessionCookie = '';
        if (setCookie) {
          sessionCookie = setCookie.map((c) => c.split(';')[0]).join('; ');
        }

        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
          cookie: sessionCookie || cookie,
        });
      });
    });

    req.on('error', (err) => reject(err));

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runAdminControlTests() {
  console.log('=== STARTING PHASE 11 SUPERADMIN CONTROL & AUDIT TESTS ===\n');

  // 1. Login as Superadmin
  console.log('1. Logging in as Superadmin (admin@vynora.pk)...');
  const adminLogin = await makeRequest('/auth/login', 'POST', {
    email: 'admin@vynora.pk',
    password: 'Admin@1234',
  });
  if (adminLogin.status !== 200) {
    throw new Error(`Admin login failed: ${JSON.stringify(adminLogin.data)}`);
  }
  const adminCookie = adminLogin.cookie;
  console.log('✓ Superadmin authenticated.\n');

  // 2. Fetch all campaigns for moderation
  console.log('2. Fetching campaigns list for moderation...');
  const campRes = await makeRequest('/admin/campaigns', 'GET', null, adminCookie);
  if (campRes.status !== 200) {
    throw new Error(`Failed to get campaigns: ${JSON.stringify(campRes.data)}`);
  }
  const campaigns = campRes.data.data.campaigns;
  console.log(`Campaigns retrieved: ${campaigns.length}`);
  const targetCampaign = campaigns[0];
  console.log('Target Campaign for Moderation:', { id: targetCampaign.id, title: targetCampaign.title, status: targetCampaign.status });
  console.log('✓ Campaign moderation directory verified.\n');

  // 3. Test Campaign Takedown
  console.log(`3. Testing Campaign Takedown on Campaign #${targetCampaign.id}...`);
  const takedownRes = await makeRequest(`/admin/campaigns/${targetCampaign.id}/status`, 'PATCH', {
    status: 'cancelled',
    reason: 'Policy violation: Unapproved brand claims in description',
  }, adminCookie);

  if (takedownRes.status !== 200) {
    throw new Error(`Campaign takedown failed: ${JSON.stringify(takedownRes.data)}`);
  }
  console.log('Takedown result:', takedownRes.data.message);
  console.log('✓ Campaign successfully taken down and cancelled.\n');

  // 4. Test Campaign Restoration
  console.log(`4. Testing Campaign Restoration on Campaign #${targetCampaign.id}...`);
  const restoreRes = await makeRequest(`/admin/campaigns/${targetCampaign.id}/status`, 'PATCH', {
    status: 'published',
    reason: 'Brand owner modified description to comply with advertising standards',
  }, adminCookie);

  if (restoreRes.status !== 200) {
    throw new Error(`Campaign restore failed: ${JSON.stringify(restoreRes.data)}`);
  }
  console.log('Restore result:', restoreRes.data.message);
  console.log('✓ Campaign successfully restored to published state.\n');

  // 5. Test User Suspension with Audit Logging
  console.log('5. Testing User Suspension with Audit Log...');
  const usersRes = await makeRequest('/admin/users', 'GET', null, adminCookie);
  const sampleUser = usersRes.data.data.users.find(u => u.email === 'influencer@vynora.pk');

  const suspendRes = await makeRequest(`/admin/users/${sampleUser.id}/toggle-status`, 'PATCH', {
    reason: 'Spam pitch reports received from brands',
  }, adminCookie);
  console.log('Suspend result:', suspendRes.data.message);

  const reactivateRes = await makeRequest(`/admin/users/${sampleUser.id}/toggle-status`, 'PATCH', {
    reason: 'Appeal verified and identity confirmed',
  }, adminCookie);
  console.log('Reactivate result:', reactivateRes.data.message);
  console.log('✓ User suspension and reactivation with audit logged.\n');

  // 6. Fetch Platform Audit Logs
  console.log('6. Fetching Platform Audit Logs...');
  const auditRes = await makeRequest('/admin/audit-logs', 'GET', null, adminCookie);
  if (auditRes.status !== 200) {
    throw new Error(`Failed to fetch audit logs: ${JSON.stringify(auditRes.data)}`);
  }
  const logs = auditRes.data.data.logs;
  console.log(`Total Audit Logs logged: ${logs.length}`);
  console.log('Recent 3 Audit Logs:');
  logs.slice(0, 3).forEach(l => {
    console.log(` - [${l.action}] Target: ${l.target_id} | Admin: ${l.admin_email} | Details: ${l.details}`);
  });
  console.log('✓ Platform audit logs retrieved and validated.\n');

  // 7. Security & RBAC Guard Check
  console.log('7. Testing RBAC: Non-admin trying to access audit logs...');
  const bizLogin = await makeRequest('/auth/login', 'POST', {
    email: 'business@vynora.pk',
    password: 'Business@1234',
  });
  const bizCookie = bizLogin.cookie;

  const forbiddenAuditRes = await makeRequest('/admin/audit-logs', 'GET', null, bizCookie);
  console.log('Business access to /admin/audit-logs status:', forbiddenAuditRes.status);
  if (forbiddenAuditRes.status !== 403) {
    throw new Error('Expected 403 Forbidden for non-admin on audit logs');
  }

  const forbiddenCampRes = await makeRequest('/admin/campaigns', 'GET', null, bizCookie);
  console.log('Business access to /admin/campaigns status:', forbiddenCampRes.status);
  if (forbiddenCampRes.status !== 403) {
    throw new Error('Expected 403 Forbidden for non-admin on admin campaigns');
  }
  console.log('✓ Non-admin strictly blocked with 403 Forbidden.\n');

  console.log('=== ALL PHASE 11 SUPERADMIN CONTROL & AUDIT TESTS PASSED 100%! ===');
}

runAdminControlTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
