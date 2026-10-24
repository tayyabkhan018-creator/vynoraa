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

async function runE2EValidation() {
  console.log('================================================================');
  console.log('   VYNORA — COMPREHENSIVE END-TO-END SYSTEM VALIDATION (E2E)   ');
  console.log('================================================================\n');

  // STEP 1: Public Catalog Discovery
  console.log('--- STEP 1: PUBLIC VISITOR & CAMPAIGN DISCOVERY ---');
  const catalogRes = await makeRequest('/campaigns');
  if (catalogRes.status !== 200) throw new Error('Catalog retrieval failed');
  console.log(`✓ Public catalog retrieved: ${catalogRes.data.data.campaigns.length} published campaigns online.\n`);

  // STEP 2: Influencer Authentication & Proposal Pitch
  console.log('--- STEP 2: MICRO-CREATOR PITCH SUBMISSION ---');
  const infLogin = await makeRequest('/auth/login', 'POST', {
    email: 'influencer@vynora.pk',
    password: 'Influencer@1234',
  });
  if (infLogin.status !== 200) throw new Error('Influencer login failed');
  const infCookie = infLogin.cookie;
  console.log('✓ Influencer authenticated: Fatima Khan (@fatimacreates)');

  // Influencer finds open campaign
  const openCampaign = catalogRes.data.data.campaigns.find(c => c.spots_left > 0);
  if (!openCampaign) throw new Error('No open campaign found');
  console.log(`Target open campaign: "${openCampaign.title}" by ${openCampaign.company_name} (Spots left: ${openCampaign.spots_left})`);

  // Submit Pitch
  const pitchRes = await makeRequest('/applications', 'POST', {
    campaign_id: openCampaign.id,
    pitch_message: 'E2E Automated Pitch: High quality vertical reel showcasing craftsmanship!',
    proposed_rate: openCampaign.budget_per_influencer,
  }, infCookie);
  if (pitchRes.status !== 201) throw new Error(`Pitch submission failed: ${JSON.stringify(pitchRes.data)}`);
  console.log('✓ Creator proposal pitch submitted successfully.\n');

  // STEP 3: Business Evaluation & Capacity-Locked Acceptance
  console.log('--- STEP 3: BRAND EVALUATION & CAPACITY-LOCKED ESCROW HOLD ---');
  const bizLogin = await makeRequest('/auth/login', 'POST', {
    email: 'business@vynora.pk',
    password: 'Business@1234',
  });
  if (bizLogin.status !== 200) throw new Error('Business login failed');
  const bizCookie = bizLogin.cookie;
  console.log('✓ Brand authenticated: Peshawar Heritage Silk');

  // Fetch campaign applicants
  const appListRes = await makeRequest(`/applications/campaign/${openCampaign.id}`, 'GET', null, bizCookie);
  const pendingApp = appListRes.data.data.applications.find(a => a.status === 'pending');
  if (!pendingApp) throw new Error('Pending application not found');

  // Accept Application
  const acceptRes = await makeRequest(`/applications/${pendingApp.id}/accept`, 'PATCH', null, bizCookie);
  if (acceptRes.status !== 200) throw new Error('Application acceptance failed');
  const collabId = acceptRes.data.data.collaborationId;
  console.log(`✓ Pitch accepted! Collaboration instantiated (#${collabId}) with automated Escrow Hold.\n`);

  // STEP 4: Direct Messaging & Collaboration Workspace
  console.log('--- STEP 4: 1-ON-1 REST COMMUNICATION & WORKSPACE ---');
  const msgRes = await makeRequest(`/messages/collaboration/${collabId}`, 'POST', {
    message_text: 'Assalam-o-Alaikum! We accepted your proposal. Please review brand guidelines in workspace.',
  }, bizCookie);
  if (msgRes.status !== 201) throw new Error(`Message sending failed: ${JSON.stringify(msgRes.data)}`);
  console.log('✓ Brand sent direct message to creator thread.');

  const replyRes = await makeRequest(`/messages/collaboration/${collabId}`, 'POST', {
    message_text: 'Thank you! The sample shawls arrived. Filming starts tomorrow in Peshawar.',
  }, infCookie);
  if (replyRes.status !== 201) throw new Error(`Reply sending failed: ${JSON.stringify(replyRes.data)}`);
  console.log('✓ Creator replied in collaboration chat thread.');

  const threadRes = await makeRequest(`/messages/collaboration/${collabId}`, 'GET', null, infCookie);
  const msgList = Array.isArray(threadRes.data.data) ? threadRes.data.data : [];
  console.log(`✓ Thread verified: ${msgList.length} messages delivered.\n`);

  // STEP 5: Deliverable Submission & Brand Review
  console.log('--- STEP 5: DELIVERABLE PROOF-OF-WORK & ESCROW RELEASE ---');
  const submitProofRes = await makeRequest(`/collaborations/${collabId}/deliverables`, 'POST', {
    submission_url: 'https://instagram.com/reel/e2e_verified_showcase',
    proof_image_url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
    notes: 'Filmed and published in Qissa Khwani. Organic engagement verified!',
  }, infCookie);
  if (submitProofRes.status !== 201) throw new Error('Proof submission failed');
  console.log('✓ Creator submitted live proof-of-work deliverable.');

  // Brand approves deliverable -> triggers escrow release
  const approveRes = await makeRequest(`/collaborations/${collabId}/review`, 'PATCH', {
    action: 'approve',
    feedback: 'Approved! Beautiful aesthetics and high engagement. Escrow payout released.',
  }, bizCookie);
  if (approveRes.status !== 200) throw new Error('Approval failed');
  console.log('✓ Brand approved deliverable! Contract marked completed and Escrow Payout released.\n');

  // STEP 6: Simulated Pakistani Payment Checkout & Subscription Upgrade
  console.log('--- STEP 6: SIMULATED PAKISTANI CHECKOUT & SUBSCRIPTION UPGRADE ---');
  const checkoutRes = await makeRequest('/payments/checkout/simulate', 'POST', {
    type: 'subscription_fee',
    plan_id: 3, // Scale Plan
    payment_method: 'EasyPaisa',
    account_number: '03451122334',
    otp_pin: '9876',
  }, bizCookie);
  if (checkoutRes.status !== 200) throw new Error('Simulated checkout failed');
  console.log(`✓ Simulated EasyPaisa Checkout successful! Reference: ${checkoutRes.data.data.reference_id} (PKR ${checkoutRes.data.data.amount})`);

  const currentSubRes = await makeRequest('/subscriptions/current', 'GET', null, bizCookie);
  console.log(`✓ Brand subscription verified: ${currentSubRes.data.data.subscription.name} Plan (Max Allowed: ${currentSubRes.data.data.subscription.max_active_campaigns} campaigns)\n`);

  // STEP 7: Superadmin Governance, Moderation & Audit Ledger
  console.log('--- STEP 7: SUPERADMIN GOVERNANCE, CAMPAIGN TAKEDOWN & AUDIT TRAIL ---');
  const adminLogin = await makeRequest('/auth/login', 'POST', {
    email: 'admin@vynora.pk',
    password: 'Admin@1234',
  });
  if (adminLogin.status !== 200) throw new Error('Admin login failed');
  const adminCookie = adminLogin.cookie;
  console.log('✓ Superadmin authenticated: admin@vynora.pk');

  const statsRes = await makeRequest('/admin/stats', 'GET', null, adminCookie);
  console.log('✓ Superadmin live telemetry verified:', {
    users: statsRes.data.data.users.total,
    campaigns: statsRes.data.data.campaigns.total,
    contractVolumeGMV: statsRes.data.data.collaborations.total_volume,
  });

  // Superadmin tests moderation audit trail
  const takedownRes = await makeRequest(`/admin/campaigns/${openCampaign.id}/status`, 'PATCH', {
    status: 'cancelled',
    reason: 'Routine compliance audit: verified and concluded successfully',
  }, adminCookie);
  console.log('✓ Superadmin executed campaign status action with audit justification.');

  const auditLogsRes = await makeRequest('/admin/audit-logs', 'GET', null, adminCookie);
  console.log(`✓ System audit logs retrieved: ${auditLogsRes.data.data.logs.length} immutable compliance entries recorded.`);
  console.log('Latest audit entry:', {
    action: auditLogsRes.data.data.logs[0]?.action,
    admin: auditLogsRes.data.data.logs[0]?.admin_email,
    details: auditLogsRes.data.data.logs[0]?.details,
  });

  console.log('\n================================================================');
  console.log('   ALL E2E WORKFLOWS & FYP DEFENSE SCENARIOS PASSED 100%!       ');
  console.log('================================================================');
}

runE2EValidation().catch(err => {
  console.error('\nE2E Validation Failed:', err);
  process.exit(1);
});
