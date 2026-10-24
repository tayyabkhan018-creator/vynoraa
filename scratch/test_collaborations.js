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
  console.log('=== STARTING PHASE 7 COLLABORATION & DELIVERABLES WORKFLOW TEST ===\n');

  // Reset collaboration state for Campaign 3
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'vynora_db',
  });

  // Ensure Campaign 3 has an accepted application and an active collaboration for testing
  await conn.query('DELETE FROM deliverables WHERE collaboration_id IN (SELECT id FROM collaborations WHERE campaign_id = 3)');
  await conn.query('DELETE FROM collaborations WHERE campaign_id = 3');
  await conn.query('DELETE FROM campaign_applications WHERE campaign_id = 3');
  await conn.query("UPDATE campaigns SET accepted_influencers = 0, status = 'published' WHERE id = 3");

  console.log('✓ Reset Campaign 3 state.');

  // 1. Influencer Fatima Khan logs in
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
  const infCookie = infLogin.headers['set-cookie']
    ? infLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';
  console.log('✓ Influencer authenticated.');

  // 2. Fatima applies to Campaign 3
  console.log('\n2. Fatima applying to Campaign 3...');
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
      pitch_message: 'Peshawar Heritage Silk chappal campaign pitch with high aesthetic video.',
      proposed_rate: 22000,
    }
  );
  const appId = applyRes.data?.data?.applicationId;
  console.log('✓ Application created, ID:', appId);

  // 3. Business logs in and accepts application -> Creates Collaboration
  console.log('\n3. Logging in as Peshawar Heritage Silk (Business)...');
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

  console.log('4. Business accepting application to trigger collaboration contract...');
  const acceptRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/applications/${appId}/accept`,
    method: 'PATCH',
    headers: { Cookie: bizCookie },
  });

  const collabId = acceptRes.data?.data?.collaborationId;
  console.log('✓ Collaboration instantiated, ID:', collabId);

  // 5. Influencer fetches collaborations list
  console.log('\n5. Influencer fetching collaborations list...');
  const infCollabsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/collaborations',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Influencer collaborations found:', infCollabsRes.data?.data?.length);
  const myCollab = infCollabsRes.data?.data?.find((c) => c.id === collabId);
  console.log('Active collaboration overview:', {
    id: myCollab?.id,
    campaign: myCollab?.campaign_title,
    business: myCollab?.company_name,
    rate: myCollab?.agreed_rate,
    status: myCollab?.status,
  });

  if (myCollab?.status !== 'in_progress') {
    throw new Error('Expected new collaboration status to be in_progress, got ' + myCollab?.status);
  }

  // 6. Fetch single collaboration details by ID
  console.log('\n6. Fetching collaboration details by ID...');
  const detailRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/collaborations/${collabId}`,
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Detail response status:', detailRes.status);
  console.log('Participants:', {
    business: detailRes.data?.data?.company_name,
    influencer: detailRes.data?.data?.influencer_name,
    socialsCount: detailRes.data?.data?.socials?.length,
    deliverablesCount: detailRes.data?.data?.deliverables?.length,
  });

  // 7. Influencer submits Deliverable Proof #1
  console.log('\n7. Influencer submitting deliverable proof (Live Reel URL + proof)...');
  const submitRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/collaborations/${collabId}/deliverables`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      submission_url: 'https://instagram.com/reel/DE_peshawari_chappal_showcase',
      proof_image_url: '/uploads/sample_insights.png',
      notes: 'Reel has been published during peak hours (8 PM PKT). Initial metrics: 18k views, 2.4k likes, 320 saves.',
    }
  );

  console.log('Deliverable submit result:', submitRes.status, submitRes.data);
  if (submitRes.status !== 201) {
    throw new Error('Failed to submit deliverable proof');
  }
  console.log('✓ Deliverable submitted. Collaboration status is now:', submitRes.data?.data?.collaborationStatus);

  // 8. Business fetches collaborations and views the submitted deliverable
  console.log('\n8. Business fetching collaborations with status=submitted filter...');
  const bizPendingRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/collaborations?status=submitted',
    method: 'GET',
    headers: { Cookie: bizCookie },
  });
  console.log('Pending review count for business:', bizPendingRes.data?.data?.length);

  // 9. Business reviews deliverable -> Requests revision
  console.log('\n9. Business reviewing deliverable -> Requesting revision with feedback...');
  const revisionRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/collaborations/${collabId}/review`,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: bizCookie,
      },
    },
    {
      action: 'request_revision',
      feedback: 'Great video aesthetic Fatima! However, please tag @PeshawarHeritageSilk in the first line of the caption and mention the 10% promo code VYNORA10.',
    }
  );
  console.log('Revision request result:', revisionRes.status, revisionRes.data);
  if (revisionRes.data?.data?.collaborationStatus !== 'revision_requested') {
    throw new Error('Expected status revision_requested, got ' + revisionRes.data?.data?.collaborationStatus);
  }
  console.log('✓ Revision requested successfully with feedback.');

  // 10. Influencer inspects updated collaboration with revision feedback
  console.log('\n10. Influencer inspecting collaboration detail after revision request...');
  const detailAfterRev = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/collaborations/${collabId}`,
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  const latestDeliverable = detailAfterRev.data?.data?.deliverables[detailAfterRev.data?.data?.deliverables.length - 1];
  console.log('Collaboration status:', detailAfterRev.data?.data?.status);
  console.log('Brand feedback received:', latestDeliverable?.business_feedback);

  // 11. Influencer submits revised deliverable
  console.log('\n11. Influencer submitting revised deliverable...');
  const resubmitRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/collaborations/${collabId}/deliverables`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      submission_url: 'https://instagram.com/reel/DE_peshawari_chappal_showcase_revised',
      proof_image_url: '/uploads/sample_insights_updated.png',
      notes: 'Caption updated with @PeshawarHeritageSilk tagged in line 1 and promo code VYNORA10 highlighted!',
    }
  );
  console.log('Resubmit result:', resubmitRes.status, resubmitRes.data);
  if (resubmitRes.data?.data?.collaborationStatus !== 'submitted') {
    throw new Error('Expected status submitted after revision, got ' + resubmitRes.data?.data?.collaborationStatus);
  }
  console.log('✓ Revised deliverable submitted for review.');

  // 12. Business approves deliverable -> Completes Collaboration
  console.log('\n12. Business approving revised deliverable (Completion & Escrow Release)...');
  const approveRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/collaborations/${collabId}/review`,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: bizCookie,
      },
    },
    {
      action: 'approve',
      feedback: 'Outstanding work! The caption formatting and reach look fantastic. Approved!',
    }
  );
  console.log('Approve result:', approveRes.status, approveRes.data);
  if (approveRes.data?.data?.collaborationStatus !== 'completed') {
    throw new Error('Expected status completed, got ' + approveRes.data?.data?.collaborationStatus);
  }
  console.log('✓ Deliverable officially approved! Collaboration completed successfully.');

  // 13. Verify cannot submit more deliverables to a completed collaboration
  console.log('\n13. Testing submission block on completed collaboration...');
  const blockedSubmit = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/collaborations/${collabId}/deliverables`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      submission_url: 'https://instagram.com/reel/late_attempt',
    }
  );
  console.log('Blocked submit status:', blockedSubmit.status, blockedSubmit.data?.message);
  if (blockedSubmit.status !== 400) {
    throw new Error('Expected 400 when submitting to completed collaboration');
  }
  console.log('✓ Completed collaboration is strictly protected against further submissions.');

  await conn.end();
  console.log('\n=== ALL PHASE 7 COLLABORATION & DELIVERABLES WORKFLOW TESTS PASSED 100%! ===');
}

run().catch((err) => {
  console.error('Test Error:', err);
  process.exit(1);
});
