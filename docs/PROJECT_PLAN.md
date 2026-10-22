# VYNORA — Project Plan & Scope

## 1. Executive Summary
VYNORA is a targeted micro-influencer marketing platform engineered for emerging markets, piloted specifically in Pakistan (starting with Peshawar, Islamabad, and Lahore). The platform enables small-and-medium businesses (SMBs) to launch affordable, authentic creator collaborations, while providing micro-influencers (1k–50k followers) with direct access to commercial brand sponsorships without middlemen agencies.

## 2. Core Stakeholders
- **Business Owner**: Discovers creators, creates campaigns with structured deliverables, evaluates applicant pitches, tracks collaboration milestones, and reviews proof of work.
- **Influencer**: Builds creator profile with verified social links, browses published brand opportunities, submits custom proposals, provides live proof deliverables, and tracks simulated payouts.
- **Superadmin**: Governs platform security, moderates offensive campaigns, suspends rogue users, inspects payment audit logs, and monitors overall platform metrics.

## 3. Scope Boundaries (FYP MVP)
- **In Scope**:
  - Dual registration & secure HttpOnly session authentication.
  - Complete campaign lifecycle (`draft` → `published` → `in_progress` → `completed`).
  - Application submissions with concurrency-safe capacity locking.
  - Milestone-based collaboration & proof-of-work review.
  - REST 1-on-1 direct messaging between active collaboration parties.
  - Pakistani simulated payment & escrow sandbox (JazzCash/EasyPaisa/Bank Transfer).
  - Role-specific dashboards and responsive UI.
  - Superadmin user and campaign moderation with audit logging.
- **Out of Scope (Deferred Post-FYP)**:
  - Commercial merchant account gateway integration.
  - Automated social engagement web scraping.
  - Native iOS/Android mobile builds.
