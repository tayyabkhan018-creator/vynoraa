# VYNORA — REST API Specification

Base Endpoint: `/api/v1`

## Health Check
- `GET /health`: Returns service status, server timestamp, and MySQL database connection status.

## Authentication (`/api/v1/auth`)
- `POST /register`: Registers new business or influencer user and associated profile.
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
- `PATCH /:id/status`: Transition campaign state (`published`, `in_progress`, etc.).

## Applications & Collaborations
- `POST /api/v1/applications`: (Influencer) Apply to campaign.
- `PATCH /api/v1/applications/:id/accept`: (Business) Accept applicant and trigger collaboration.
- `POST /api/v1/collaborations/:id/deliverables`: (Influencer) Submit work proof.
- `PATCH /api/v1/collaborations/:id/approve`: (Business) Approve work and release escrow.

## Messaging (`/api/v1/messages`)
- `GET /collaboration/:collabId`: Fetch message thread.
- `POST /collaboration/:collabId`: Post message to thread.

## Admin (`/api/v1/admin`)
- `GET /stats`: Aggregated platform statistics.
- `GET /users`: User directory with moderation controls.
- `PATCH /users/:id/toggle-status`: Suspend or reactivate user.
