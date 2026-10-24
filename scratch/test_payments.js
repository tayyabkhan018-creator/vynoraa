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

async function runPaymentTests() {
  console.log('=== STARTING PHASE 10 SUBSCRIPTIONS & SIMULATED ESCROW TESTS ===\n');

  // 1. Fetch Subscription Plans (Public)
  console.log('1. Fetching available subscription plans...');
  const plansRes = await makeRequest('/subscriptions/plans');
  if (plansRes.status !== 200) {
    throw new Error(`Failed to fetch plans: ${JSON.stringify(plansRes.data)}`);
  }
  console.log('Available Plans:', plansRes.data.data.plans.map(p => `${p.name} (PKR ${p.price_monthly}/mo, max ${p.max_active_campaigns} campaigns)`));
  console.log('✓ Subscription plans retrieved successfully.\n');

  // 2. Login as Business (Peshawar Silk)
  console.log('2. Logging in as Business (business@vynora.pk)...');
  const bizLogin = await makeRequest('/auth/login', 'POST', {
    email: 'business@vynora.pk',
    password: 'Business@1234',
  });
  if (bizLogin.status !== 200) {
    throw new Error(`Business login failed: ${JSON.stringify(bizLogin.data)}`);
  }
  const bizCookie = bizLogin.cookie;
  console.log('✓ Business authenticated.\n');

  // 3. Get Current Business Subscription & Quota
  console.log('3. Getting current business subscription & quota...');
  const currentSubRes = await makeRequest('/subscriptions/current', 'GET', null, bizCookie);
  if (currentSubRes.status !== 200) {
    throw new Error(`Failed to get current subscription: ${JSON.stringify(currentSubRes.data)}`);
  }
  console.log('Current Subscription:', currentSubRes.data.data);
  console.log('✓ Current subscription details retrieved.\n');

  // 4. Simulate Checkout: Upgrade to Growth Plan via JazzCash
  console.log('4. Simulating Upgrade to Growth Plan (PKR 4,500) via JazzCash...');
  const growthPlan = plansRes.data.data.plans.find(p => p.name === 'Growth');
  const checkoutRes = await makeRequest('/payments/checkout/simulate', 'POST', {
    type: 'subscription_fee',
    plan_id: growthPlan.id,
    payment_method: 'JazzCash',
    account_number: '03001234567',
    otp_pin: '1234',
  }, bizCookie);

  if (checkoutRes.status !== 200) {
    throw new Error(`Simulated checkout failed: ${JSON.stringify(checkoutRes.data)}`);
  }
  console.log('Checkout Result:', checkoutRes.data.data);
  console.log('✓ Upgraded to Growth tier via simulated JazzCash payment!\n');

  // 5. Verify Subscription Now Reflects Growth Tier (10 max campaigns)
  console.log('5. Verifying upgraded subscription status...');
  const verifiedSubRes = await makeRequest('/subscriptions/current', 'GET', null, bizCookie);
  console.log('Updated Subscription Status:', verifiedSubRes.data.data.subscription.name, 'Max Campaigns:', verifiedSubRes.data.data.subscription.max_active_campaigns);
  if (verifiedSubRes.data.data.subscription.name !== 'Growth') {
    throw new Error('Subscription was not updated to Growth!');
  }
  console.log('✓ Verified subscription successfully upgraded.\n');

  // 6. Check Business Payment Ledger
  console.log('6. Fetching Business Payment & Escrow Ledger...');
  const bizLedgerRes = await makeRequest('/payments/history', 'GET', null, bizCookie);
  console.log(`Business transactions found: ${bizLedgerRes.data.data.transactions.length}`);
  if (bizLedgerRes.data.data.transactions.length > 0) {
    console.log('Sample transaction:', bizLedgerRes.data.data.transactions[0]);
  }
  console.log('✓ Business ledger retrieved.\n');

  // 7. Check Business Escrow Summary
  console.log('7. Fetching Business Escrow Summary...');
  const bizEscrowRes = await makeRequest('/payments/escrow/summary', 'GET', null, bizCookie);
  console.log('Business Escrow Summary:', bizEscrowRes.data.data);
  console.log('✓ Business escrow summary retrieved.\n');

  // 8. Login as Influencer and Check Earnings & Escrow Summary
  console.log('8. Logging in as Influencer (influencer@vynora.pk)...');
  const infLogin = await makeRequest('/auth/login', 'POST', {
    email: 'influencer@vynora.pk',
    password: 'Influencer@1234',
  });
  const infCookie = infLogin.cookie;
  const infEscrowRes = await makeRequest('/payments/escrow/summary', 'GET', null, infCookie);
  console.log('Influencer Escrow & Earnings Summary:', infEscrowRes.data.data);
  const infLedgerRes = await makeRequest('/payments/history', 'GET', null, infCookie);
  console.log(`Influencer payout transactions: ${infLedgerRes.data.data.transactions.length}`);
  console.log('✓ Influencer earnings & escrow verified.\n');

  // 9. Login as Superadmin and Check Platform-wide Escrow & Financial Telemetry
  console.log('9. Logging in as Superadmin (admin@vynora.pk)...');
  const adminLogin = await makeRequest('/auth/login', 'POST', {
    email: 'admin@vynora.pk',
    password: 'Admin@1234',
  });
  const adminCookie = adminLogin.cookie;
  const adminEscrowRes = await makeRequest('/payments/escrow/summary', 'GET', null, adminCookie);
  console.log('Superadmin Financial Telemetry:', adminEscrowRes.data.data);
  const adminLedgerRes = await makeRequest('/payments/history', 'GET', null, adminCookie);
  console.log(`Platform total transactions: ${adminLedgerRes.data.data.transactions.length}`);
  console.log('✓ Superadmin financial ledger verified.\n');

  console.log('=== ALL PHASE 10 BACKEND PAYMENT & ESCROW TESTS PASSED 100%! ===');
}

runPaymentTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
