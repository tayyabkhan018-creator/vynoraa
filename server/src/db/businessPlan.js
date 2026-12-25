// The one plan businesses pay for. Without it nobody can activate a business account.
async function ensureBusinessPlan(db) {
  await db.query(`
    INSERT INTO subscription_plans (name, price_monthly, max_active_campaigns, perks_json)
    VALUES
      ('Business Monthly', 3000.00, 10, '["Business account registration", "Up to 10 active campaigns", "Creator discovery & direct messaging", "Escrow-protected collaborations"]')
    ON DUPLICATE KEY UPDATE
      price_monthly=VALUES(price_monthly),
      max_active_campaigns=VALUES(max_active_campaigns),
      perks_json=VALUES(perks_json);
  `);
}

module.exports = { ensureBusinessPlan };
