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
  console.log('=== STARTING PHASE 8 DIRECT MESSAGING & COMMUNICATION TEST ===\n');

  // Find an active collaboration between Peshawar Heritage Silk and Fatima Khan
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'vynora_db',
  });

  const [collabRows] = await conn.query(`
    SELECT col.id, col.campaign_id, col.influencer_id, col.business_id
    FROM collaborations col
    JOIN influencer_profiles ip ON col.influencer_id = ip.id
    JOIN business_profiles bp ON col.business_id = bp.id
    WHERE ip.username = 'fatimacreates' AND bp.company_name = 'Peshawar Heritage Silk'
    LIMIT 1
  `);

  if (collabRows.length === 0) {
    throw new Error('No active collaboration found between Fatima and Peshawar Heritage Silk. Run db:seed first!');
  }

  const collabId = collabRows[0].id;
  console.log('Using Collaboration ID for messaging test:', collabId);

  // Clean existing messages in this thread for isolated test
  await conn.query('DELETE FROM messages WHERE collaboration_id = ?', [collabId]);
  console.log('✓ Cleaned message thread for clean test run.');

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
  const infCookie = infLogin.headers['set-cookie']
    ? infLogin.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ')
    : '';
  console.log('✓ Influencer authenticated.');

  // 2. Business login
  console.log('\n2. Logging in as Peshawar Heritage Silk (Business)...');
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

  // 3. 3rd Creator (Zainab) login to test security barrier
  console.log('\n3. Logging in as Zainab Malik (Unauthorized 3rd party)...');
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
  console.log('✓ Zainab authenticated.');

  // 4. Test security: Zainab tries to access Fatima & Peshawar Silk's message thread
  console.log('\n4. Testing security: Zainab attempting to access private collaboration thread...');
  const blockedGet = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/messages/collaboration/${collabId}`,
    method: 'GET',
    headers: { Cookie: zainabCookie },
  });
  console.log('Unauthorized GET status:', blockedGet.status, blockedGet.data?.message);
  if (blockedGet.status !== 403) {
    throw new Error('Expected 403 Forbidden for unauthorized thread access, got ' + blockedGet.status);
  }
  console.log('✓ Unauthorized read strictly blocked with 403 Forbidden.');

  // 5. Test security: Zainab tries to post a message into the thread
  console.log('\n5. Testing security: Zainab attempting to post into private collaboration thread...');
  const blockedPost = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/messages/collaboration/${collabId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: zainabCookie,
      },
    },
    { message_text: 'Unauthorized intruding message' }
  );
  console.log('Unauthorized POST status:', blockedPost.status, blockedPost.data?.message);
  if (blockedPost.status !== 403) {
    throw new Error('Expected 403 Forbidden for unauthorized posting, got ' + blockedPost.status);
  }
  console.log('✓ Unauthorized message injection strictly blocked with 403 Forbidden.');

  // 6. Test input validation: Empty message
  console.log('\n6. Testing empty message validation...');
  const emptyRes = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/messages/collaboration/${collabId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    { message_text: '   ' }
  );
  console.log('Empty message status:', emptyRes.status, emptyRes.data?.message);
  if (emptyRes.status !== 400) {
    throw new Error('Expected 400 Bad Request for empty message');
  }
  console.log('✓ Empty message rejected with 400 Bad Request.');

  // 7. Influencer Fatima sends first message
  console.log('\n7. Fatima sending kickoff message to brand...');
  const sendRes1 = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/messages/collaboration/${collabId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: infCookie,
      },
    },
    {
      message_text: 'Hi Peshawar Heritage Silk! Excited to collaborate on the winter collection. When can you ship the silk shawls to University Town, Peshawar?',
    }
  );
  console.log('Message 1 send status:', sendRes1.status);
  console.log('Message data:', {
    id: sendRes1.data?.data?.id,
    sender: sendRes1.data?.data?.sender_name,
    role: sendRes1.data?.data?.sender_role,
    text: sendRes1.data?.data?.message_text,
    is_read: sendRes1.data?.data?.is_read,
  });

  if (sendRes1.status !== 201) {
    throw new Error('Failed to send message 1');
  }
  console.log('✓ First message dispatched successfully.');

  // 8. Check Business unread counts before reading
  console.log('\n8. Checking unread count for Business...');
  const bizUnreadPre = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/messages/unread-count',
    method: 'GET',
    headers: { Cookie: bizCookie },
  });
  console.log('Business unread count:', bizUnreadPre.data?.data?.unread_count);
  if (bizUnreadPre.data?.data?.unread_count < 1) {
    throw new Error('Expected unread count >= 1 for business, got ' + bizUnreadPre.data?.data?.unread_count);
  }
  console.log('✓ Unread message tracked correctly.');

  // 9. Business fetches thread -> Auto marks as read
  console.log('\n9. Business opening and reading thread...');
  const bizReadRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: `/api/v1/messages/collaboration/${collabId}`,
    method: 'GET',
    headers: { Cookie: bizCookie },
  });
  console.log('Fetched messages count:', bizReadRes.data?.data?.length);
  const msg1 = bizReadRes.data?.data[0];
  console.log('Message 1 retrieved:', {
    sender: msg1?.sender_name,
    text: msg1?.message_text,
  });

  // Verify unread count is now 0 after reading
  const bizUnreadPost = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/messages/unread-count',
    method: 'GET',
    headers: { Cookie: bizCookie },
  });
  console.log('Business unread count after opening thread:', bizUnreadPost.data?.data?.unread_count);
  if (bizUnreadPost.data?.data?.unread_count !== 0) {
    throw new Error('Expected unread count to be 0 after reading, got ' + bizUnreadPost.data?.data?.unread_count);
  }
  console.log('✓ Read receipt executed: unread count cleared to 0.');

  // 10. Business replies to Fatima
  console.log('\n10. Business replying to Fatima...');
  const sendRes2 = await request(
    {
      hostname: 'localhost',
      port: 5000,
      path: `/api/v1/messages/collaboration/${collabId}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: bizCookie,
      },
    },
    {
      message_text: 'Assalam-o-Alaikum Fatima! We are dispatching 2 premium shawls via TCS today. Expect delivery by tomorrow afternoon. Let us know once received!',
    }
  );
  console.log('Message 2 send status:', sendRes2.status);
  console.log('Reply data:', {
    sender: sendRes2.data?.data?.sender_name,
    role: sendRes2.data?.data?.sender_role,
    text: sendRes2.data?.data?.message_text,
  });
  if (sendRes2.status !== 201) {
    throw new Error('Failed to send message 2');
  }
  console.log('✓ Business reply dispatched successfully.');

  // 11. Fetch conversations list for Influencer
  console.log('\n11. Influencer fetching conversation threads list...');
  const infConvRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/v1/messages/conversations',
    method: 'GET',
    headers: { Cookie: infCookie },
  });
  console.log('Conversations count for influencer:', infConvRes.data?.data?.length);
  const thread = infConvRes.data?.data?.find((t) => t.collaboration_id === collabId);
  console.log('Thread preview:', {
    partner: thread?.company_name,
    campaign: thread?.campaign_title,
    last_message: thread?.last_message_text,
    unread_count: thread?.unread_count,
  });

  if (thread?.unread_count !== 1) {
    throw new Error('Expected 1 unread message for influencer from brand reply, got ' + thread?.unread_count);
  }
  console.log('✓ Thread summary, counterparty metadata & unread badge confirmed!');

  await conn.end();
  console.log('\n=== ALL PHASE 8 DIRECT MESSAGING & COMMUNICATION TESTS PASSED 100%! ===');
}

run().catch((err) => {
  console.error('Test Error:', err);
  process.exit(1);
});
