const PLAN_DAYS = 30;

// Business registration is a monthly subscription (PKR 3,000 / 30 days).
// A business is "active" only while it has a non-expired active subscription.
async function getActiveSubscription(db, userId) {
  const [rows] = await db.query(
    `SELECT bs.id AS subscription_id, bs.status, bs.starts_at, bs.expires_at,
            sp.id AS plan_id, sp.name, sp.price_monthly, sp.max_active_campaigns, sp.perks_json
     FROM business_subscriptions bs
     JOIN business_profiles bp ON bs.business_id = bp.id
     JOIN subscription_plans sp ON bs.plan_id = sp.id
     WHERE bp.user_id = ? AND bs.status = 'active' AND bs.expires_at > NOW()
     ORDER BY bs.expires_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

// There is one plan, so the cheapest is the monthly business registration
async function getBusinessPlan(db) {
  const [rows] = await db.query(
    'SELECT id, name, price_monthly, max_active_campaigns FROM subscription_plans ORDER BY price_monthly ASC LIMIT 1'
  );
  return rows[0] || null;
}

// Adds 30 days. Renewing early keeps the remaining days: the new period starts at the current expiry.
// Run it in a transaction that has locked the business profile.
async function addSubscriptionPeriod(connection, { userId, businessId, planId }) {
  const current = await getActiveSubscription(connection, userId);
  const expiresAt = current ? new Date(current.expires_at) : new Date();
  expiresAt.setDate(expiresAt.getDate() + PLAN_DAYS);

  await connection.query(
    "UPDATE business_subscriptions SET status = 'cancelled' WHERE business_id = ? AND status = 'active'",
    [businessId]
  );
  await connection.query(
    `INSERT INTO business_subscriptions (business_id, plan_id, status, starts_at, expires_at)
     VALUES (?, ?, 'active', CURRENT_TIMESTAMP, ?)`,
    [businessId, planId, expiresAt]
  );
}

module.exports = { getActiveSubscription, getBusinessPlan, addSubscriptionPeriod };
