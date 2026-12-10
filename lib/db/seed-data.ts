import type { Project, ScopeAlert, ScopeItem } from "@/types";

export const DEMO_PROJECT_ID = "8f4b2c1a-9d3e-4b7a-a1c5-6e2f8d4b9a10";

export const SAMPLE_SAAS_CONTRACT_TEXT = `STATEMENT OF WORK (SOW) — VANTAGE ANALYTICS B2B SAAS PORTAL
Client: Vantage Metrics Inc.
Agency: Northstar Digital Studio
Contract Value: $8,400 Fixed Milestone | Change-Order Rate: $85/hour
Timeline: 6 Weeks (Kickoff May 4 – Launch June 15)

1. INCLUDED DELIVERABLES
- Responsive Marketing Site & Auth Flow: 4-page Next.js web application with email/password authentication via Supabase Auth and role-based access (Admin & Member).
- Interactive KPI Dashboard: Single-tenant analytics dashboard displaying 5 core revenue charts (MRR, Churn, ARPU, Active Seats, Trial Conversion) sourced from CSV upload or PostgreSQL views.
- Stripe Subscription Billing: Standard Stripe Checkout integration for 2 subscription tiers (Starter & Growth) with webhook syncing for active/canceled status.
- Automated Transactional Emails: Welcome email, password reset, and monthly usage summary emails via Resend.
- QA & Production Deployment: Deployment to Vercel with staging preview environment and 14-day post-launch bug warranty.

2. EXPLICIT EXCLUSIONS (OUT OF SCOPE)
- SSO / SAML Enterprise Authentication (Okta, Azure AD, OneLogin) is excluded from Phase 1.
- Native Mobile Applications (iOS / Android) or React Native wrappers are not included.
- Custom AI Copilot, LLM chat interfaces, or predictive ML forecasting models are excluded.
- Third-Party CRM / ERP Integrations (Salesforce, HubSpot, NetSuite, SAP) are out of scope.
- Multi-Language Localization (i18n) and white-label custom domain routing are excluded.

3. REVISION LIMITS
- Up to 2 rounds of consolidated UI/UX design revisions per milestone. Additional revision cycles or design overhauls after milestone sign-off are billed at the hourly Change-Order rate ($85/hr).

4. TIMELINE & CHANGE GOVERNANCE
- Delivery window is 6 weeks contingent on client feedback within 48 business hours. Any new feature requests, third-party integrations, or scope additions require a written Change Order approved prior to engineering work.`;

export const DEMO_SOW_TEXT = `STATEMENT OF WORK (SOW) — E-COMMERCE WEB APP FOR NOVARETAIL
Client: NovaRetail Goods LLC
Contract Value: $3,500 Fixed Scope | Out-of-Scope Hourly Rate: $60/hr
Project Duration: 4 Weeks

1. INCLUDED DELIVERABLES
- Storefront & Product Catalog: Responsive Next.js web storefront featuring homepage hero, collection filtering (up to 150 SKUs), search bar, and product detail pages with size/color selectors.
- Shopping Cart & Standard Stripe Checkout: Persistent shopping cart drawer and standard credit/debit card checkout powered by Stripe Checkout with order confirmation emails.
- Customer Account Portal: Basic account registration, login, saved shipping address, and order history list.
- Admin Inventory Dashboard: Protected admin panel for NovaRetail staff to add/edit products, adjust stock quantities, and update order fulfillment statuses.
- Basic SEO & Analytics Setup: Meta tags, OpenGraph previews, sitemap generation, and Google Analytics 4 event tracking.

2. EXPLICIT EXCLUSIONS (OUT OF SCOPE)
- Digital Wallet & BNPL Integrations: Apple Pay, Google Pay, Klarna, and Affirm are explicitly excluded from Phase 1.
- Dark Mode / Multi-Theme Switching: The storefront will be built strictly in NovaRetail's single light brand theme.
- Native Mobile Apps (iOS/Android) and Progressive Web App offline sync are excluded.
- Custom ERP, Warehouse Management (SAP/NetSuite), or Third-Party Loyalty Points engines are out of scope.
- Custom Subscription / Auto-Ship recurring billing workflows are excluded.

3. REVISION LIMITS
- Includes up to 2 rounds of design and copy revisions prior to final staging sign-off. Additional revision rounds or layout overhauls are billed at $60/hr.

4. TIMELINE & GOVERNANCE
- 4-week delivery schedule (Week 1: Wireframes & Setup, Week 2: Catalog & Cart, Week 3: Stripe & Admin, Week 4: QA & Launch). Any additions outside Section 1 require written Change-Order approval at $60/hr.`;

export interface LocalDatabaseSnapshot {
  projects: Project[];
  scope_items: ScopeItem[];
  scope_alerts: ScopeAlert[];
}

export function createInitialSeedData(): LocalDatabaseSnapshot {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

  const demoProject: Project = {
    id: DEMO_PROJECT_ID,
    name: "E-Commerce Web App for NovaRetail",
    client_name: "NovaRetail Goods LLC",
    hourly_rate: 60,
    slack_channel_id: "C07NOVARETAIL",
    raw_sow_text: DEMO_SOW_TEXT,
    status: "active",
    created_at: hoursAgo(96),
  };

  const demoScopeItems: ScopeItem[] = [
    {
      id: "a1000001-0000-4000-8000-000000000001",
      project_id: DEMO_PROJECT_ID,
      category: "deliverable",
      title: "Responsive Storefront & Product Catalog",
      description:
        "Next.js storefront with homepage hero, collection filtering (up to 150 SKUs), search bar, and product detail pages with size/color selectors.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000002",
      project_id: DEMO_PROJECT_ID,
      category: "deliverable",
      title: "Shopping Cart & Standard Stripe Card Checkout",
      description:
        "Persistent cart drawer and standard credit/debit card checkout via Stripe Checkout with automated order confirmation emails.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000003",
      project_id: DEMO_PROJECT_ID,
      category: "deliverable",
      title: "Customer Account Portal",
      description:
        "Registration, login, saved shipping addresses, and customer order history view.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000004",
      project_id: DEMO_PROJECT_ID,
      category: "deliverable",
      title: "Admin Inventory Dashboard",
      description:
        "Staff portal to create/edit products, manage stock quantities, and update order fulfillment statuses.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000005",
      project_id: DEMO_PROJECT_ID,
      category: "deliverable",
      title: "Basic SEO & GA4 Tracking",
      description:
        "Meta tags, OpenGraph cards, XML sitemap, and Google Analytics 4 event tracking.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000006",
      project_id: DEMO_PROJECT_ID,
      category: "exclusion",
      title: "Digital Wallets & BNPL (Apple Pay, Google Pay, Klarna)",
      description:
        "Apple Pay, Google Pay, Klarna, and Affirm checkout integrations are explicitly excluded from Phase 1.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000007",
      project_id: DEMO_PROJECT_ID,
      category: "exclusion",
      title: "Dark Mode & Multi-Theme Switching",
      description:
        "Storefront is built strictly in NovaRetail's single light brand theme; dark mode is out of scope.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000008",
      project_id: DEMO_PROJECT_ID,
      category: "exclusion",
      title: "ERP / Warehouse Sync & Loyalty Points Engine",
      description:
        "Custom SAP/NetSuite warehouse integrations, loyalty points, and recurring subscription auto-ship workflows are excluded.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000009",
      project_id: DEMO_PROJECT_ID,
      category: "exclusion",
      title: "Native iOS / Android Mobile Apps",
      description:
        "Native mobile apps and offline PWA synchronization are outside the web SOW.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000010",
      project_id: DEMO_PROJECT_ID,
      category: "revision_limit",
      title: "2 Rounds of Design & Copy Revisions",
      description:
        "Up to 2 consolidated rounds of design and copy revisions prior to staging sign-off; additional rounds billed at $60/hr.",
      created_at: hoursAgo(96),
    },
    {
      id: "a1000001-0000-4000-8000-000000000011",
      project_id: DEMO_PROJECT_ID,
      category: "timeline",
      title: "4-Week Delivery Schedule ($3,500 SOW)",
      description:
        "Week 1: Wireframes & Setup, Week 2: Catalog & Cart, Week 3: Stripe & Admin, Week 4: QA & Launch.",
      created_at: hoursAgo(96),
    },
  ];

  const demoAlerts: ScopeAlert[] = [
    {
      id: "b2000001-0000-4000-8000-000000000001",
      project_id: DEMO_PROJECT_ID,
      source: "slack",
      sender_name: "Maya Lin (NovaRetail VP)",
      client_message:
        "Love the product pages! Quick ask — can we also build a customer loyalty points wallet where shoppers earn 5% credit on every order and redeem it at checkout?",
      is_scope_creep: true,
      confidence_score: 97,
      contract_gap_reasoning:
        "Explicit SOW Exclusion: Section 2 explicitly excludes 'Third-Party Loyalty Points engines' from Phase 1. Implementing a points ledger, accrual rules, and checkout credit redemption introduces new database models, Stripe discount handling, and account UI beyond the agreed $3,500 storefront SOW.",
      estimated_hours: 14,
      calculated_cost: 840,
      suggested_reply:
        "Thanks so much, Maya — thrilled you're loving the product pages! A 5% loyalty points wallet is a great retention idea for NovaRetail. Since loyalty point engines are outside our Phase 1 SOW (Section 2 Exclusions), I'd be happy to scope this as a quick Change Order: approximately 14 hours at our agreed $60/hr rate ($840 total). Would you like us to add this as a fast-follow right after launch or bundle it into this sprint?",
      status: "pending",
      created_at: hoursAgo(3),
    },
    {
      id: "b2000001-0000-4000-8000-000000000002",
      project_id: DEMO_PROJECT_ID,
      source: "slack",
      sender_name: "Devon Brooks (NovaRetail Ops)",
      client_message:
        "Can you wire up an automated nightly sync between our NetSuite ERP inventory table and the new admin dashboard so stock updates automatically?",
      is_scope_creep: true,
      confidence_score: 95,
      contract_gap_reasoning:
        "Explicit SOW Exclusion: Section 2 explicitly excludes 'Custom ERP, Warehouse Management (SAP/NetSuite)' integrations. The signed SOW only includes a manual Admin Inventory Dashboard for staff stock updates.",
      estimated_hours: 12,
      calculated_cost: 720,
      suggested_reply:
        "Hi Devon! Automating stock sync with NetSuite would definitely save your ops team time. Under our current SOW, inventory updates are managed via the Admin Dashboard and ERP/NetSuite integrations are listed outside Phase 1 scope. We can build a reliable nightly NetSuite sync job as a Change Order estimated at 12 hours ($720 at $60/hr). Let me know if you'd like me to send over the Change Order approval!",
      status: "approved_billed",
      created_at: hoursAgo(26),
    },
    {
      id: "b2000001-0000-4000-8000-000000000003",
      project_id: DEMO_PROJECT_ID,
      source: "simulator",
      sender_name: "Maya Lin (NovaRetail VP)",
      client_message:
        "Hey team, thanks for the staging link! Just checking in — will the size and color filters on the product catalog be ready for our Thursday review?",
      is_scope_creep: false,
      confidence_score: 94,
      contract_gap_reasoning:
        "In-Scope Check-In: Routine status inquiry regarding collection filtering and size/color selectors, which are explicitly included under Section 1 ('Storefront & Product Catalog'). No Change Order required.",
      estimated_hours: 0,
      calculated_cost: 0,
      suggested_reply: "",
      status: "dismissed",
      created_at: hoursAgo(18),
    },
  ];

  return {
    projects: [demoProject],
    scope_items: demoScopeItems,
    scope_alerts: demoAlerts,
  };
}
