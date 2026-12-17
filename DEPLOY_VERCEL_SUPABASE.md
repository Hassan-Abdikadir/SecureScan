# Deploying SecureScan PRO to Supabase + Vercel + Custom Domain

> **Engineered by Hassan Abdikadir**

SecureScan is pre-configured for **unified full-stack deployment on Vercel** (React Frontend + Python FastAPI Backend under one domain) backed by **Supabase PostgreSQL**.

---

## Step 1: Set Up Supabase PostgreSQL

1. Create a new Supabase project named **`SecureScan`** (recommended region: `eu-west-1`).
2. Open **SQL Editor** in Supabase and run `supabase/migrations/001_init_securescan.sql` (creates all 6 tables, indexes, and enables RLS on every public table).
3. Go to **Connect → Transaction Pooler (Port 6543)** and copy the URI:
   ```text
   postgresql://postgres.<project-ref>:<YOUR_DB_PASSWORD>@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?sslmode=require
   ```

---

## Step 2: Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import **`Hassan-Abdikadir/SecureScan`**.
2. Vercel automatically detects `vercel.json` (builds `frontend/dist` and serves FastAPI at `/api/*` via `api/index.py`).
3. Add these **Environment Variables** in Vercel Project Settings:

| Variable | Value |
| :--- | :--- |
| `DATABASE_URL` | Your Supabase Transaction Pooler URI (`postgresql://...6543/postgres?sslmode=require`) |
| `JWT_SECRET` | A strong random 64-character secret string |
| `ALLOWED_ORIGINS` | `https://securescan.yourdomain.com,https://your-vercel-app.vercel.app` |
| `ALLOW_PRIVATE_NETWORKS` | `false` |

> Leave `VITE_API_BASE_URL` **unset** on Vercel so the frontend automatically calls `/api/v1` on the same domain with zero CORS issues!

4. Click **Deploy**.

---

## Step 3: Connect Your Custom Domain in Vercel

1. In Vercel, open **Project → Settings → Domains** and add your domain (e.g., `securescan.yourdomain.com` or `yourdomain.com`).
2. Add the DNS record at your DNS provider (Cloudflare / Namecheap / GoDaddy):
   - **Subdomain** (e.g. `securescan.yourdomain.com`):
     - Type: `CNAME` | Name: `securescan` | Value: `cname.vercel-dns.com`
   - **Apex / Root Domain** (e.g. `yourdomain.com`):
     - Type: `A` | Name: `@` | Value: `76.76.21.21`
3. Wait 1–5 minutes for Vercel to provision your free automatic SSL/TLS certificate!
4. Update `ALLOWED_ORIGINS` in Vercel to include `https://<your-custom-domain>` and redeploy once.
