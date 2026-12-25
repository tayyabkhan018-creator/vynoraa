# VYNORA — Database Schema & DDL Design

## 1. Database Specifications
- **Engine**: MySQL 8.x / MariaDB (XAMPP default)
- **Character Set**: `utf8mb4`
- **Collation**: `utf8mb4_unicode_ci`
- **Storage Engine**: `InnoDB` with strict Foreign Key constraints

## 2. Table Catalog
1. `users`: Core authentication and role assignments (`business`, `influencer`, `admin`). `google_sub` holds the connected Google account ID.
2. `business_profiles`: Company details, contact, city, and branding.
3. `influencer_profiles`: Creator details, niches, minimum rates, and bio.
4. `social_accounts`: Influencer external profile links (Instagram, TikTok, YouTube).
5. `campaigns`: Marketing initiatives posted by businesses.
6. `campaign_applications`: Proposals submitted by influencers.
7. `collaborations`: Active contracts generated upon application acceptance.
8. `deliverables`: Proof-of-work URLs and insight screenshots submitted by creators.
9. `messages`: Direct 1-on-1 communication between collaboration participants.
10. `payments`: Ledger for simulated subscription and escrow transactions.
11. `notifications`: In-app state change alerts.
12. `admin_audit_logs`: Audit trail for moderation actions.
13. `password_resets`: Hashed, single-use password reset tokens with expiry.
14. `support_messages`: Messages between admins and a brand or creator, one thread per user.
15. `blocked_messages`: Chat messages stopped for containing a phone number or email address, with who sent them and whether an admin has reviewed them.
