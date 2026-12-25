const { getPool } = require('../config/db');
const { getPaymentAccounts } = require('../utils/paymentAccounts');
const { cleanPayoutAccount } = require('../utils/payoutAccount');
const { getBusinessPlan, addSubscriptionPeriod } = require('../utils/subscription');

// Real payments without a payment company. A brand sends money to VYNORA's account and an admin checks
// that it arrived. An admin also sends every creator payout and refund, then records it here.

const REFERENCE = /^[A-Z0-9-]{6,40}$/;
const UPLOADED_IMAGE = /^\/uploads\/img-[\w-]+\.(jpg|jpeg|png|webp)$/;
const MAX_REASON_LENGTH = 500;

// An error whose message is meant for the person using the site
function refuse(status, message) {
  return Object.assign(new Error(message), { status });
}

async function inTransaction(run) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await run(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Wraps a route: sends what it returns, or the message of a refusal
function route(status, handler) {
  return async (req, res, next) => {
    try {
      return res.status(status).json({ status: 'success', ...(await handler(req)) });
    } catch (error) {
      if (!error.status) return next(error);
      return res.status(error.status).json({ status: 'error', message: error.message });
    }
  };
}

function readReference(value) {
  const reference = String(value || '').replace(/\s/g, '').toUpperCase();
  if (!REFERENCE.test(reference)) {
    throw refuse(400, 'Enter the transaction ID from the payment receipt. It has 6 to 40 letters or numbers.');
  }
  return reference;
}

function readPayoutAccount(method, value) {
  const account = cleanPayoutAccount(method, value);
  if (account) return account;
  throw refuse(
    400,
    method === 'Bank Transfer'
      ? 'Enter the full IBAN. It starts with PK and has 24 letters and numbers.'
      : 'Enter the mobile number of the account, such as 03001234567.'
  );
}

function readReason(value) {
  const reason = String(value || '').trim();
  if (!reason || reason.length > MAX_REASON_LENGTH) {
    throw refuse(400, `Give a reason, in up to ${MAX_REASON_LENGTH} characters.`);
  }
  return reason;
}

// Transaction IDs are unique in the database, so one payment can't be used twice
async function saveReference(connection, sql, params) {
  try {
    return await connection.query(sql, params);
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error;
    throw refuse(409, 'This transaction ID was already used. Check that it is the right one.');
  }
}

function sendAdminMessage(connection, userId, adminId, text) {
  return connection.query('INSERT INTO support_messages (user_id, sender_id, message_text) VALUES (?, ?, ?)', [
    userId,
    adminId,
    text,
  ]);
}

function writeAuditLog(connection, adminId, action, targetId, details) {
  return connection.query('INSERT INTO admin_audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)', [
    adminId,
    action,
    targetId,
    details.slice(0, 255),
  ]);
}

const rupees = (amount) => `PKR ${Number(amount).toLocaleString('en-US')}`;

/**
 * Whether payments are real, and for a business the accounts to pay to
 * GET /api/v1/payments/accounts
 */
exports.getAccounts = route(200, async (req) => {
  const accounts = getPaymentAccounts();
  return { data: { payments_are_real: accounts.length > 0, accounts: req.user.role === 'business' ? accounts : [] } };
});

async function findPlanFee(connection, userId) {
  // The lock stops two payments being sent at the same moment
  const [[business]] = await connection.query('SELECT id FROM business_profiles WHERE user_id = ? FOR UPDATE', [userId]);
  const plan = await getBusinessPlan(connection);
  if (!business || !plan) throw refuse(404, 'The business plan is not available. Message the VYNORA admins.');

  const [waiting] = await connection.query(
    "SELECT id FROM payments WHERE user_id = ? AND type = 'subscription_fee' AND status = 'pending' LIMIT 1",
    [userId]
  );
  if (waiting.length > 0) throw refuse(409, 'We are already checking your last payment.');
  return { type: 'subscription_fee', amount: plan.price_monthly, contractId: null };
}

async function findDeposit(connection, userId, contractId) {
  const [[contract]] = await connection.query(
    `SELECT col.id, col.agreed_rate, col.status
     FROM collaborations col
     JOIN business_profiles bp ON bp.id = col.business_id
     WHERE col.id = ? AND bp.user_id = ? FOR UPDATE`,
    [Number(contractId), userId]
  );
  if (!contract) throw refuse(404, 'Contract not found.');
  if (contract.status !== 'in_progress') throw refuse(409, 'This contract no longer needs a deposit.');

  const [deposits] = await connection.query(
    "SELECT id FROM payments WHERE collaboration_id = ? AND type = 'escrow_hold' AND status != 'failed' LIMIT 1",
    [contract.id]
  );
  if (deposits.length > 0) throw refuse(409, 'The deposit for this contract was already sent.');
  return { type: 'escrow_hold', amount: contract.agreed_rate, contractId: contract.id };
}

/**
 * A business reports money it has sent, for its plan or, with `collaboration_id`, for a contract deposit.
 * The amount comes from the database, never from the request.
 * POST /api/v1/payments/manual
 */
exports.submitPayment = route(201, async (req) => {
  const { payment_method: method, collaboration_id: contractId } = req.body;
  if (!getPaymentAccounts().some((account) => account.method === method)) {
    throw refuse(400, 'Choose one of the payment methods shown.');
  }
  const reference = readReference(req.body.reference_id);
  const proof = String(req.body.proof_screenshot_url || '');
  if (!UPLOADED_IMAGE.test(proof)) throw refuse(400, 'Add a screenshot of your payment receipt.');

  await inTransaction(async (connection) => {
    const due =
      contractId === undefined
        ? await findPlanFee(connection, req.user.id)
        : await findDeposit(connection, req.user.id, contractId);
    await saveReference(
      connection,
      `INSERT INTO payments (user_id, collaboration_id, amount, type, status, payment_method, proof_screenshot_url, reference_id)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [req.user.id, due.contractId, due.amount, due.type, method, proof, reference]
    );
  });
  return { message: 'Payment sent for approval.' };
});

/**
 * A creator chooses where an approved payout goes
 * PATCH /api/v1/payments/payouts/:id/account
 */
exports.setPayoutAccount = route(200, async (req) => {
  const method = req.body.payment_method;
  const account = readPayoutAccount(method, req.body.account_number);
  const [result] = await getPool().query(
    `UPDATE payments SET payment_method = ?, account_number = ?
     WHERE id = ? AND user_id = ? AND type = 'escrow_release' AND status = 'pending'`,
    [method, account, req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) throw refuse(404, 'This payout was not found, or it was already sent.');
  return { message: 'Payout account saved.' };
});

/**
 * Money an admin has to deal with, oldest first: payments to check and payouts to send
 * GET /api/v1/admin/payments/pending
 */
exports.getPending = route(200, async () => {
  const [rows] = await getPool().query(
    `SELECT p.id, p.type, p.amount, p.payment_method, p.account_number, p.proof_screenshot_url, p.reference_id,
            p.created_at, p.collaboration_id, u.email, COALESCE(bp.company_name, ip.full_name) AS name,
            c.title AS campaign_title
     FROM payments p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
     LEFT JOIN collaborations col ON col.id = p.collaboration_id
     LEFT JOIN campaigns c ON c.id = col.campaign_id
     WHERE p.status = 'pending'
     ORDER BY p.created_at, p.id`
  );
  return {
    data: {
      payments: rows.filter((row) => row.type !== 'escrow_release'),
      payouts: rows.filter((row) => row.type === 'escrow_release'),
    },
  };
});

/**
 * Approve a payment that arrived, or reject it with a reason for the business.
 * An approved plan fee starts the plan. An approved deposit lets the creator start.
 * PATCH /api/v1/admin/payments/:id/review
 */
exports.reviewPayment = route(200, async (req) => {
  const { action } = req.body;
  if (!['approve', 'reject'].includes(action)) throw refuse(400, 'Choose approve or reject.');
  const reason = action === 'reject' ? readReason(req.body.reason) : '';

  await inTransaction(async (connection) => {
    const [[payment]] = await connection.query(
      `SELECT p.id, p.user_id, p.type, p.amount, p.reference_id, p.status, bp.id AS business_id, bp.company_name
       FROM payments p
       JOIN business_profiles bp ON bp.user_id = p.user_id
       WHERE p.id = ? AND p.type IN ('subscription_fee', 'escrow_hold') FOR UPDATE`,
      [req.params.id]
    );
    if (!payment) throw refuse(404, 'Payment not found.');
    if (payment.status !== 'pending') throw refuse(409, 'This payment was already reviewed.');

    if (action === 'approve') {
      await connection.query("UPDATE payments SET status = 'successful' WHERE id = ?", [payment.id]);
      if (payment.type === 'subscription_fee') {
        const plan = await getBusinessPlan(connection);
        if (!plan) throw refuse(409, 'There is no business plan. Run "npm run db:setup" on the server first.');
        await addSubscriptionPeriod(connection, {
          userId: payment.user_id,
          businessId: payment.business_id,
          planId: plan.id,
        });
      }
    } else {
      // The suffix frees the transaction ID, so the business can send a corrected payment with it
      await connection.query(
        "UPDATE payments SET status = 'failed', reference_id = CONCAT(reference_id, '-REJECTED-', id) WHERE id = ?",
        [payment.id]
      );
      await sendAdminMessage(
        connection,
        payment.user_id,
        req.user.id,
        `Your payment ${payment.reference_id} was not approved. Reason: ${reason}`
      );
    }

    const kind = payment.type === 'subscription_fee' ? 'Plan payment' : 'Contract deposit';
    const verb = action === 'approve' ? 'approved' : 'rejected';
    await writeAuditLog(
      connection,
      req.user.id,
      `PAYMENT_${verb.toUpperCase()}`,
      payment.id,
      `${kind} ${payment.reference_id} (${rupees(payment.amount)}) from ${payment.company_name} ${verb}. ${reason}`.trim()
    );
  });
  return { message: action === 'approve' ? 'Payment approved.' : 'Payment rejected.' };
});

/**
 * Every creator payout, the ones still to send first
 * GET /api/v1/admin/payouts
 */
exports.getPayouts = route(200, async () => {
  const [payouts] = await getPool().query(
    `SELECT p.id, p.amount, p.status, p.payment_method, p.account_number, p.reference_id, p.created_at,
            p.collaboration_id, u.email, ip.full_name AS name, c.title AS campaign_title
     FROM payments p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN influencer_profiles ip ON ip.user_id = u.id
     LEFT JOIN collaborations col ON col.id = p.collaboration_id
     LEFT JOIN campaigns c ON c.id = col.campaign_id
     WHERE p.type = 'escrow_release'
     ORDER BY p.status = 'pending' DESC, p.id DESC`
  );
  return { data: { payouts } };
});

/**
 * Record a payout the admin has sent to a creator. The admin gives the account when the creator has not.
 * PATCH /api/v1/admin/payouts/:id/paid
 */
exports.markPayoutPaid = route(200, async (req) => {
  const reference = readReference(req.body.reference_id);

  await inTransaction(async (connection) => {
    const [[payout]] = await connection.query(
      "SELECT id, user_id, amount, status, payment_method, account_number FROM payments WHERE id = ? AND type = 'escrow_release' FOR UPDATE",
      [req.params.id]
    );
    if (!payout) throw refuse(404, 'Payout not found.');
    if (payout.status !== 'pending') throw refuse(409, 'This payout was already sent.');
    const method = payout.account_number ? payout.payment_method : req.body.payment_method;
    const account = readPayoutAccount(method, req.body.account_number);
    // The creator may have added or changed it while the admin was sending the money
    if (payout.account_number && payout.account_number !== account) {
      throw refuse(409, 'The creator changed the payout account. Refresh the page and check where you sent the money.');
    }

    await saveReference(
      connection,
      "UPDATE payments SET status = 'successful', payment_method = ?, account_number = ?, reference_id = ? WHERE id = ?",
      [method, account, reference, payout.id]
    );
    await sendAdminMessage(
      connection,
      payout.user_id,
      req.user.id,
      `We sent your payout of ${rupees(payout.amount)} by ${method}. Transaction ID: ${reference}`
    );
    await writeAuditLog(
      connection,
      req.user.id,
      'PAYOUT_SENT',
      payout.id,
      `Payout of ${rupees(payout.amount)} sent by ${method}. Transaction ID ${reference}.${payout.account_number ? '' : ' The admin entered the account.'}`
    );
  });
  return { message: 'Payout recorded.' };
});

/**
 * Record a deposit the admin has sent back to the business, and close the contract so it can't be paid out too
 * POST /api/v1/admin/collaborations/:id/refund
 */
exports.refundDeposit = route(201, async (req) => {
  const reference = readReference(req.body.reference_id);
  const reason = readReason(req.body.reason);

  await inTransaction(async (connection) => {
    const [[contract]] = await connection.query(
      `SELECT col.id, col.status, bp.user_id AS business_user_id, ip.user_id AS creator_user_id, c.title
       FROM collaborations col
       JOIN business_profiles bp ON bp.id = col.business_id
       JOIN influencer_profiles ip ON ip.id = col.influencer_id
       JOIN campaigns c ON c.id = col.campaign_id
       WHERE col.id = ? FOR UPDATE`,
      [req.params.id]
    );
    if (!contract) throw refuse(404, 'Contract not found.');
    if (['completed', 'cancelled'].includes(contract.status)) {
      throw refuse(409, `This contract is already ${contract.status}, so its deposit can't be refunded.`);
    }
    const [[deposit]] = await connection.query(
      `SELECT amount, payment_method FROM payments
       WHERE collaboration_id = ? AND type = 'escrow_hold' AND status = 'successful'
         AND proof_screenshot_url IS NOT NULL LIMIT 1`,
      [contract.id]
    );
    if (!deposit) throw refuse(409, 'This contract has no real deposit to refund.');

    await saveReference(
      connection,
      `INSERT INTO payments (user_id, collaboration_id, amount, type, status, payment_method, reference_id)
       VALUES (?, ?, ?, 'refund', 'successful', ?, ?)`,
      [contract.business_user_id, contract.id, deposit.amount, deposit.payment_method, reference]
    );
    await connection.query("UPDATE collaborations SET status = 'cancelled' WHERE id = ?", [contract.id]);
    await sendAdminMessage(
      connection,
      contract.business_user_id,
      req.user.id,
      `We refunded your deposit of ${rupees(deposit.amount)} for "${contract.title}" and closed the contract. Transaction ID: ${reference}. Reason: ${reason}`
    );
    await sendAdminMessage(
      connection,
      contract.creator_user_id,
      req.user.id,
      `We closed your contract for "${contract.title}" and refunded the business. Reason: ${reason}`
    );
    await writeAuditLog(
      connection,
      req.user.id,
      'DEPOSIT_REFUNDED',
      contract.id,
      `Deposit of ${rupees(deposit.amount)} for contract ${contract.id} refunded (${reference}). ${reason}`
    );
  });
  return { message: 'Refund recorded and contract closed.' };
});
