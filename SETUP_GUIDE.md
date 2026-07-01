# ReconciliAR - Complete Third-Party Setup Guide

Follow this guide in order. Budget ~2 hours for complete setup. Keep all credentials in a password manager as you go.

---

## Prerequisites

- [ ] A Google account (for Gmail API setup)
- [ ] A credit card (required for most free tiers, but you won't be charged)
- [ ] A Canadian business bank account (for QBO sandbox testing)
- [ ] Git installed locally
- [ ] Node.js 18+ installed

---

## 1. Clerk Setup (Authentication & Organizations)

**Purpose:** User authentication, multi-tenant organization management

### Steps:

1. **Create Account**
   - Go to https://clerk.com
   - Click "Start building for free"
   - Sign up with GitHub or email

2. **Create Application**
   - Click "Create Application"
   - Name: `ReconciliAR Dev`
   - Select authentication methods:
     - ✅ Email
     - ✅ Google (for easier onboarding)
   - Click "Create Application"

3. **Enable Organizations**
   - In left sidebar: Settings → Organizations
   - Toggle "Enable organizations" ON
   - Set organization settings:
     - ✅ Allow users to create organizations
     - ✅ Require admin approval: OFF (for now)
     - ✅ Allow members to leave: ON

4. **Configure Session Settings**
   - Go to Settings → Sessions
   - Session lifetime: 7 days (or as preferred)
   - Multi-session handling: Allow

5. **Get Your Keys**
   - Go to API Keys in left sidebar
   - Copy these values (you'll need them later):
     ```
     NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
     CLERK_SECRET_KEY=sk_test_...
     ```

6. **Set Redirect URLs (do this after you create the Next.js app)**
   - Go to Settings → URLs
   - Set these paths:
     - Sign-in URL: `/sign-in`
     - Sign-up URL: `/sign-up`
     - After sign-in: `/dashboard`
     - After sign-up: `/onboarding`

7. **Add Metadata Fields**
   - Go to Customize → Organization Settings
   - Add custom metadata fields:
     - `subscriptionPlan` (string) - free, pro, agency
     - `subscriptionStatus` (string) - active, past_due, cancelled
     - `stripeCustomerId` (string)
     - `clientQuota` (number) - how many clients allowed
     - `transferQuota` (number) - transfers per month

**Save for .env.local:**
```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
CLERK_SECRET_KEY=sk_test_xxxxx
```

---

## 2. Neon Setup (PostgreSQL Database)

**Purpose:** Serverless PostgreSQL database

### Steps:

1. **Create Account**
   - Go to https://neon.tech
   - Click "Sign up"
   - Sign up with GitHub (recommended)

2. **Create Project**
   - Project name: `reconciliar-dev`
   - PostgreSQL version: 16 (latest)
   - Region: **US East (Ohio)** or **US West (Oregon)** (closest to Vercel's regions)
   - Click "Create project"

3. **Get Connection String**
   - On project dashboard, you'll see connection details
   - Copy the **DATABASE_URL** (it looks like):
     ```
     postgresql://username:password@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
     ```

4. **Create Additional Branches (Optional but Recommended)**
   - In left sidebar: Branches
   - Create branch for staging:
     - Name: `staging`
     - This gives you a separate DB for testing

5. **Enable Connection Pooling**
   - Go to project Settings
   - Under "Connection pooling" → Enable
   - This prevents connection exhaustion with serverless functions

**Save for .env.local:**
```bash
DATABASE_URL=postgresql://username:password@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

---

## 3. Trigger.dev Setup (Background Jobs & Scheduled Tasks)

**Purpose:** Email polling jobs, invoice syncing, scheduled tasks

### Steps:

1. **Create Account**
   - Go to https://trigger.dev
   - Sign up with GitHub

2. **Create Project**
   - Click "Create new project"
   - Project name: `reconciliar`
   - Select region: Same as your Neon DB region

3. **Get API Keys**
   - On project dashboard, go to "Environments"
   - Copy the **DEV** environment keys:
     ```
     TRIGGER_PUBLIC_API_KEY=tr_dev_xxxxx
     TRIGGER_SECRET_KEY=tr_sk_dev_xxxxx
     ```

4. **Note Your Project ID**
   - You'll see a Project ID (looks like `proj_xxxxx`)
   - Save this for later

**Save for .env.local:**
```bash
TRIGGER_PUBLIC_API_KEY=tr_dev_xxxxx
TRIGGER_SECRET_KEY=tr_sk_dev_xxxxx
```

**Setup Notes:**
- Trigger.dev v3 uses a CLI to deploy jobs
- You'll run `npx trigger.dev@latest dev` during development
- Jobs are defined in `src/trigger/` directory

---

## 4. Gmail API Setup (Email Ingestion - Phase 1)

**Purpose:** OAuth read-only access to user Gmail for Interac email parsing

### Steps:

1. **Create Google Cloud Project**
   - Go to https://console.cloud.google.com
   - Click "Select a project" → "New Project"
   - Project name: `ReconciliAR`
   - Click "Create"

2. **Enable Gmail API**
   - In search bar, type "Gmail API"
   - Click "Gmail API"
   - Click "Enable"

3. **Configure OAuth Consent Screen**
   - Left sidebar: APIs & Services → OAuth consent screen
   - User Type: **External** (for now; can change to Internal later if you have Google Workspace)
   - Click "Create"
   
   **App Information:**
   - App name: `ReconciliAR`
   - User support email: Your email
   - App logo: Skip for now
   - Application home page: `https://reconciliar.com` (or localhost for dev)
   - Authorized domains: Leave empty for dev
   - Developer contact: Your email
   - Click "Save and Continue"
   
   **Scopes:**
   - Click "Add or Remove Scopes"
   - Filter for "Gmail API"
   - Select: `https://www.googleapis.com/auth/gmail.readonly`
   - Click "Update" → "Save and Continue"
   
   **Test Users (for development):**
   - Add your email address
   - Add 2-3 test user emails
   - Click "Save and Continue"

4. **Create OAuth Credentials**
   - Left sidebar: Credentials
   - Click "Create Credentials" → "OAuth client ID"
   - Application type: **Web application**
   - Name: `ReconciliAR Web Client`
   
   **Authorized JavaScript origins:**
   ```
   http://localhost:3000
   https://reconciliar.vercel.app
   ```
   
   **Authorized redirect URIs:**
   ```
   http://localhost:3000/api/auth/gmail/callback
   https://reconciliar.vercel.app/api/auth/gmail/callback
   ```
   
   - Click "Create"
   - **IMPORTANT:** Download the JSON or copy:
     - Client ID
     - Client Secret

**Save for .env.local:**
```bash
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
```

**Production Notes:**
- Before public launch, you'll need to submit for Google OAuth verification
- This requires a privacy policy, terms of service, and a demo video
- Budget 1-2 weeks for Google review

---

## 5. QuickBooks Online API Setup (QBO Integration)

**Purpose:** OAuth access to read invoices and write payments

### Steps:

1. **Create Intuit Developer Account**
   - Go to https://developer.intuit.com
   - Click "Sign up" or "Sign in"
   - Create account with your email

2. **Create App**
   - Go to "My Apps" → "Create an app"
   - Select "QuickBooks Online and Payments"
   - App name: `ReconciliAR`
   - Click "Create app"

3. **Get Sandbox Keys**
   - On your app dashboard, go to "Keys & credentials"
   - Under "Development" section:
     - Copy **Client ID**
     - Copy **Client Secret**

4. **Configure Redirect URIs**
   - Still in "Keys & credentials"
   - Under "Redirect URIs", add:
     ```
     http://localhost:3000/api/auth/qbo/callback
     https://reconciliar.vercel.app/api/auth/qbo/callback
     ```
   - Click "Save"

5. **Set Scopes**
   - The default scope is: `com.intuit.quickbooks.accounting`
   - This gives read/write access to invoices and payments
   - No action needed unless you want to restrict further

6. **Create Sandbox Test Company**
   - In left sidebar: "Sandbox"
   - Click "Create sandbox company"
   - Company name: `ReconciliAR Test Co`
   - Industry: Any
   - This creates a QBO company with sample data for testing

**Save for .env.local:**
```bash
QBO_CLIENT_ID=ABxxxxx
QBO_CLIENT_SECRET=xxxxx
QBO_REDIRECT_URI=http://localhost:3000/api/auth/qbo/callback
QBO_ENVIRONMENT=sandbox
```

**Production Deployment Notes:**
- Production keys require app verification by Intuit
- If you want to list in Intuit App Store: plan for 4-6 week review
- For direct-to-customer (no App Store): verification is faster (~1 week)

---

## 6. Postmark Setup (Email Forwarding Fallback)

**Purpose:** Allow users to forward Interac emails instead of OAuth

### Steps:

1. **Create Account**
   - Go to https://postmarkapp.com
   - Sign up for free (100 emails/month free tier)

2. **Create Server**
   - Click "Create a Server"
   - Server name: `ReconciliAR Inbound`
   - Click "Create server"

3. **Enable Inbound**
   - Go to "Inbound" tab
   - Toggle "Enable inbound" ON
   - Note the inbound email pattern: `anything@inbound.yourdomain.com`

4. **Add Webhook Endpoint**
   - Under "Inbound webhook URL", enter:
     ```
     https://reconciliar.vercel.app/api/webhooks/postmark
     ```
   - (You'll build this endpoint later)

5. **Get Server API Token**
   - Go to "API Tokens" tab
   - Copy the **Server API token**

6. **Configure Inbound Domain (requires DNS access)**
   - Go to "Inbound" tab → "Add Inbound Domain"
   - Enter your domain (e.g., `reconciliar.com`)
   - Add the provided MX records to your DNS:
     ```
     Priority 10: inbound.postmarkapp.com
     ```
   - Verify domain

**Save for .env.local:**
```bash
POSTMARK_SERVER_TOKEN=xxxxx-xxxxx-xxxxx-xxxxx
POSTMARK_INBOUND_DOMAIN=inbound.reconciliar.com
```

**Development Workaround:**
- Use Postmark's test mode: emails to `test-xxxxx@inbound.postmarkapp.com` are accepted
- Each client can have a unique `test-{clientId}@inbound.postmarkapp.com` address

---

## 7. Stripe Setup (Billing & Subscriptions)

**Purpose:** Subscription management and payment processing

### Steps:

1. **Create Account**
   - Go to https://stripe.com
   - Click "Sign up"
   - Complete business verification (can skip for test mode)

2. **Get Test API Keys**
   - Go to Developers → API keys
   - Copy:
     - **Publishable key** (starts with `pk_test_`)
     - **Secret key** (starts with `sk_test_`)

3. **Create Products**
   - Go to Products → "Add product"
   
   **Product 1: Pro Plan**
   - Name: `ReconciliAR Pro`
   - Description: `5 clients, 500 transfers/month`
   - Pricing model: Standard pricing
   - Price: `$29 CAD` per month
   - Billing period: Monthly
   - Click "Save product"
   - Copy the **Price ID** (starts with `price_`)
   
   **Product 2: Agency Plan**
   - Name: `ReconciliAR Agency`
   - Description: `Unlimited clients and transfers`
   - Price: `$99 CAD` per month
   - Click "Save product"
   - Copy the **Price ID**

4. **Set Up Webhook Endpoint**
   - Go to Developers → Webhooks
   - Click "Add endpoint"
   - Endpoint URL: `https://reconciliar.vercel.app/api/webhooks/stripe`
   - Select events to listen to:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
   - Click "Add endpoint"
   - Copy the **Signing secret** (starts with `whsec_`)

**Save for .env.local:**
```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
STRIPE_PRICE_PRO=price_xxxxx
STRIPE_PRICE_AGENCY=price_xxxxx
```

---

## 8. Sentry Setup (Error Tracking)

**Purpose:** Real-time error monitoring and debugging

### Steps:

1. **Create Account**
   - Go to https://sentry.io
   - Sign up with GitHub

2. **Create Project**
   - Select platform: **Next.js**
   - Project name: `reconciliar`
   - Alert frequency: Weekly (you can adjust later)
   - Click "Create Project"

3. **Get DSN**
   - On project dashboard, you'll see your DSN:
     ```
     https://xxxxx@xxxxx.ingest.sentry.io/xxxxx
     ```
   - Copy this

4. **Enable Source Maps (for production debugging)**
   - Go to Settings → Projects → reconciliar
   - Under "Source Maps", toggle ON
   - You'll configure the upload in Next.js later

**Save for .env.local:**
```bash
NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@xxxxx.ingest.sentry.io/xxxxx
SENTRY_ORG=your-org-slug
SENTRY_PROJECT=reconciliar
```

---

## 9. Axiom Setup (Structured Logging)

**Purpose:** Query logs, trace requests, debug production issues

### Steps:

1. **Create Account**
   - Go to https://axiom.co
   - Sign up with GitHub
   - Free tier: 500MB/month

2. **Create Dataset**
   - Click "Create dataset"
   - Name: `reconciliar-logs`
   - Description: `Application logs`
   - Click "Create"

3. **Get API Token**
   - Go to Settings → API Tokens
   - Click "Create token"
   - Name: `ReconciliAR Ingest`
   - Permissions: Ingest only
   - Click "Create"
   - Copy the token

**Save for .env.local:**
```bash
AXIOM_TOKEN=xaat-xxxxx-xxxxx-xxxxx
AXIOM_DATASET=reconciliar-logs
```

---

## 10. Vercel Setup (Hosting)

**Purpose:** Frontend hosting, API routes, edge functions

### Steps:

1. **Create Account**
   - Go to https://vercel.com
   - Sign up with GitHub

2. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   vercel login
   ```

3. **Link Project (do this after Next.js app is created)**
   ```bash
   cd saas
   vercel link
   ```

4. **Add Environment Variables**
   - Go to project Settings → Environment Variables
   - Add all the keys from your `.env.local` (see consolidated list below)
   - Set them for: Production, Preview, Development

**Save for later:**
- No keys needed in `.env.local` for Vercel itself
- But you'll deploy with: `vercel --prod`

---

## 11. Consolidated `.env.local` File

Create this file in your project root after setting up all services:

```bash
# Clerk (Auth)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
CLERK_SECRET_KEY=sk_test_xxxxx

# Neon (Database)
DATABASE_URL=postgresql://username:password@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require

# Trigger.dev (Background Jobs)
TRIGGER_PUBLIC_API_KEY=tr_dev_xxxxx
TRIGGER_SECRET_KEY=tr_sk_dev_xxxxx

# Gmail API
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback

# QuickBooks Online
QBO_CLIENT_ID=ABxxxxx
QBO_CLIENT_SECRET=xxxxx
QBO_REDIRECT_URI=http://localhost:3000/api/auth/qbo/callback
QBO_ENVIRONMENT=sandbox

# Postmark (Email Forwarding)
POSTMARK_SERVER_TOKEN=xxxxx-xxxxx-xxxxx-xxxxx
POSTMARK_INBOUND_DOMAIN=inbound.reconciliar.com

# Stripe (Billing)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
STRIPE_PRICE_PRO=price_xxxxx
STRIPE_PRICE_AGENCY=price_xxxxx

# Sentry (Error Tracking)
NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@xxxxx.ingest.sentry.io/xxxxx
SENTRY_ORG=your-org-slug
SENTRY_PROJECT=reconciliar

# Axiom (Logging)
AXIOM_TOKEN=xaat-xxxxx-xxxxx-xxxxx
AXIOM_DATASET=reconciliar-logs

# App Config
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

**Security Note:**
- Add `.env.local` to `.gitignore` (Next.js does this by default)
- Never commit this file
- Use a password manager to store these values securely

---

## 12. Testing Your Setup

After creating the Next.js app (Phase 1), verify each integration:

### Clerk Test:
```bash
# Run dev server
npm run dev

# Visit http://localhost:3000/sign-in
# You should see Clerk's sign-in UI
```

### Neon Test:
```bash
# Run Drizzle push (after schema is created)
npm run db:push

# Check Neon dashboard - you should see tables
```

### Trigger.dev Test:
```bash
# Start Trigger.dev dev server
npx trigger.dev@latest dev

# You should see "Connected to Trigger.dev"
```

### Gmail API Test:
- Create an OAuth flow test route
- Visit the route → should redirect to Google consent screen
- Approve → should return with access token

### QBO Test:
- Similar OAuth flow test
- Should open Intuit login → select sandbox company → approve

---

## Next Steps

Once all services are configured:

1. **Create Next.js app** (Phase 1 of the build order)
2. **Install dependencies**:
   ```bash
   npm install @clerk/nextjs drizzle-orm @neondatabase/serverless
   npm install @trigger.dev/sdk googleapis stripe @sentry/nextjs
   npm install -D drizzle-kit
   ```

3. **Start building** following the Phase 1 deliverables from the master prompt

---

## Troubleshooting

### Common Issues:

**Clerk:** "Invalid publishable key"
- Make sure you're using the key from the correct environment (dev vs prod)
- Keys must start with `pk_test_` or `pk_live_`

**Neon:** "connection refused"
- Check if connection pooling is enabled
- Verify SSL mode is set: `?sslmode=require`

**Gmail API:** "redirect_uri_mismatch"
- The URI in your code must EXACTLY match what's in Google Cloud Console
- Include http:// or https://
- No trailing slashes

**QBO:** "Invalid client_id"
- Make sure you're using sandbox keys, not production keys
- Check that QBO_ENVIRONMENT is set to `sandbox`

**Stripe:** Webhook fails
- For local testing, use Stripe CLI: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
- Get the webhook signing secret from CLI output

---

## Estimated Costs (Monthly)

All services below with typical early-stage usage:

| Service | Free Tier | Cost After Free Tier |
|---------|-----------|----------------------|
| Clerk | 10,000 MAU | $25/month per 1,000 MAU |
| Neon | 10 projects, 3GB storage | $19/month for Pro |
| Trigger.dev | 1,000,000 task runs | $20/month for Pro |
| Gmail API | Free | N/A (pay for Google Cloud if heavy usage) |
| QBO API | Free | N/A |
| Postmark | 100 emails/month | $15/month for 10,000 |
| Stripe | Free | 2.9% + 30¢ per transaction |
| Sentry | 5,000 errors/month | $26/month for Team |
| Axiom | 500MB/month | $25/month for 100GB |
| Vercel | 100GB bandwidth | $20/month for Pro |

**Total for first ~100 users:** $0–50/month (staying in free tiers)

---

## Setup Checklist

- [ ] Clerk account + app created, keys saved
- [ ] Neon project + database created, connection string saved
- [ ] Trigger.dev project created, API keys saved
- [ ] Google Cloud project + Gmail API enabled + OAuth configured
- [ ] Intuit Developer account + QBO sandbox app created
- [ ] Postmark server created + inbound configured
- [ ] Stripe account + test products created + webhook configured
- [ ] Sentry project created, DSN saved
- [ ] Axiom dataset created, token saved
- [ ] Vercel account created (will link project in Phase 1)
- [ ] `.env.local` file created with all keys
- [ ] `.env.local` added to `.gitignore`

**Ready to build!** 🚀

Proceed to Phase 1: Repository scaffold and Drizzle schema.
