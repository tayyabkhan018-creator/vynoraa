# VYNORA — REST API Specification

Base Endpoint: `/api/v1`

## Health Check
- `GET /health`: Returns service status, server timestamp, and MySQL database connection status.

## Authentication (`/api/v1/auth`)
- `POST /register`: Registers new business or influencer user and associated profile. Send `google_credential` instead of `email` and `password` to sign up with Google.
- New passwords need at least 8 characters (12 for admins) with a capital letter, a number and a special character.
- `GET /google`: Returns the public Google client ID, or `null` when Google sign in is not set up.
- `POST /google`: Signs in with a Google ID token (`credential`). Returns `user`, or `next`: `profile` (new visitor, continue at `/register`) or `password` (an account with this email exists, send `password` once to connect it).
- `POST /login`: Authenticates user and issues signed HttpOnly session cookie.
- `POST /logout`: Clears session cookie.
- `GET /me`: Returns authenticated user context and profile.
- `PUT /password`: Updates account password.

## Profiles (`/api/v1/profiles`)
- `GET /business/me`: Authenticated business profile.
- `PUT /business/me`: Update business details.
- `GET /influencer/me`: Authenticated influencer profile and social links.
- `PUT /influencer/me`: Update influencer details.
- `GET /influencers`: Directory search and filtering for business discovery.

## Campaigns (`/api/v1/campaigns`)
- `GET /`: List published campaigns (with pagination and search filters).
- `GET /:id`: Campaign details and requirements.
- `POST /`: (Business) Create new campaign.
- `PUT /:id`: (Business) Update campaign details.
- `PATCH /:id/status`: Set a draft or published campaign to `draft`, `published` or `cancelled`. Cancelled is final for the business; only an admin can restore the campaign.

## Applications & Collaborations
- `POST /api/v1/applications`: (Influencer) Apply to campaign.
- `PATCH /api/v1/applications/:id/accept`: (Business) Accept applicant and trigger collaboration.
- `POST /api/v1/collaborations/:id/deliverables`: (Influencer) Submit work proof.
- `PATCH /api/v1/collaborations/:id/approve`: (Business) Approve work and release escrow.

## Payments
Payments are real once a payment account is set in `server/.env`, and a demo until then. The site never moves money itself: people send it, and an admin confirms it.
- `GET /api/v1/payments/accounts`: Whether payments are real, and the accounts a business can pay to.
- `POST /api/v1/payments/manual`: A business reports a payment (`payment_method`, `reference_id`, `proof_screenshot_url`) for its plan, or for a contract deposit with `collaboration_id`.
- `PATCH /api/v1/payments/payouts/:id/account`: A creator chooses where a payout goes (`payment_method`, `account_number`).
- `GET /api/v1/admin/payments/pending`: Payments to check and payouts to send.
- `PATCH /api/v1/admin/payments/:id/review`: `approve` starts the plan or the contract. `reject` needs a `reason`, which the business receives as a message.
- `GET /api/v1/admin/payouts`: Every creator payout, the ones still to send first.
- `PATCH /api/v1/admin/payouts/:id/paid`: Records a payout the admin has sent (`reference_id`, `payment_method`, `account_number`). The account must match the creator's own, if they gave one.
- `POST /api/v1/admin/collaborations/:id/refund`: Records a refunded deposit (`reference_id`, `reason`) and closes the contract.
- `POST /api/v1/payments/checkout/simulate`: Records a demo payment. Refused once payments are real.

## Limits
Sign in, sign up, password, upload and chat requests are limited. Over the limit the response is 429.

## Messaging (`/api/v1/messages`)
- `GET /collaboration/:collabId`: Fetch message thread.
- `POST /collaboration/:collabId`: Post message to thread. A brand or creator message with a phone number or email address is not sent: the response is 422 and the attempt is saved for the admins.
- `GET /support/:userId`: Thread between a brand or creator and the admins. Admins can open any user's thread, others only their own.
- `POST /support/:userId`: Post message to that thread.

## Admin (`/api/v1/admin`)
- `GET /stats`: Aggregated platform statistics.
- `GET /details/:section`: Records behind a dashboard card. `section` is `accounts`, `contracts`, `campaigns`, `proofs`, `revenue`, `subscriptions`, `escrow`, `payouts` or `warnings`.
- `GET /chat-warnings/unreviewed`: Number of blocked chat messages not reviewed yet.
- `PATCH /chat-warnings/:id/review`: Mark a blocked chat message as reviewed.
- `GET /admins`: List admin accounts without credential data.
- `POST /admins`: Create an admin account (admin only; password minimum 12 characters).
- `GET /users`: User directory with moderation controls.
- `PATCH /users/:id/toggle-status`: Suspend or reactivate user.
- `DELETE /users`: Permanently delete selected brand/influencer accounts. Requires a JSON body with `userIds` (an array of user IDs); related records are removed and each deletion is audit logged.
- `DELETE /payments`: Permanently delete chosen transactions with `{ "paymentIds": [1, 2] }`, or all of them with `{ "confirm": "DELETE" }`. Subscriptions are kept and the deletion is audit logged.

## Account Security (`/api/v1/auth`)
- `POST /forgot-password`: Emails a single-use reset link (valid 30 minutes) if the account exists. The response is the same either way.
- `POST /reset-password`: Sets a new password. Requires `token` and `newPassword`.
- `PUT /password`: Update the authenticated user's password by providing the current and new passwords.
