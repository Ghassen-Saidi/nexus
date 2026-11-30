# Step 10: Production Deployment

## 📋 Overview

Deploy the complete Nexus OS system to production, including Next.js frontend, Hugging Face Space backend, Supabase database, and Telegram bot.

## 🎯 Objectives

- ✅ Deploy Next.js to production
- ✅ Configure Hugging Face Space for production
- ✅ Set up custom domain
- ✅ Configure SSL certificates
- ✅ Set up monitoring and backups
- ✅ Perform smoke tests
- ✅ Create rollback plan

## ⏱️ Estimated Time: 2-3 hours

---

## 🌐 Deployment Architecture

```
Production Environment:
┌─────────────────────────────────────────────────┐
│                Cloudflare/CDN (Optional)        │
│                    (SSL Termination)            │
└─────────────────┬───────────────────────────────┘
                  │
                  │ HTTPS
                  │
┌─────────────────▼───────────────────────────────┐
│           Next.js Frontend (Vercel)             │
│         - https://nexus-os.com                  │
│         - Optimized, cached, CDN                │
└─────────────────┬───────────────────────────────┘
                  │
                  │ API Calls
                  │
┌─────────────────▼───────────────────────────────┐
│      Hugging Face Space (Backend)               │
│     - https://nexus-backend.hf.space            │
│     - LangChain + Ollama + Telegram             │
└─────────────────┬───────────────────────────────┘
                  │
                  │ PostgreSQL Connection
                  │
┌─────────────────▼───────────────────────────────┐
│          Supabase (Database)                    │
│     - https://your-project.supabase.co         │
│     - Automated backups, RLS, monitoring        │
└─────────────────────────────────────────────────┘
```

---

## 📝 Deployment Steps

### Step 10.1: Prepare Supabase for Production

1. **Enable Point-in-Time Recovery (PITR)**
   - Go to Supabase Dashboard → Database → Backups
   - Enable PITR for 7-30 days retention
   - This allows recovery to any point in time

2. **Configure Automated Backups**
   - Go to Database → Backups
   - Enable daily backups
   - Set retention period (7-30 days)

3. **Review RLS Policies for Production**
   ```sql
   -- Ensure RLS is production-ready
   -- Remove any overly permissive policies

   -- Example: Restrict tasks to user's own data
   ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

   DROP POLICY IF EXISTS "Tasks are viewable by everyone" ON tasks;

   CREATE POLICY "Users can view own tasks"
     ON tasks FOR SELECT
     USING (user_id = auth.uid());

   CREATE POLICY "Users can create own tasks"
     ON tasks FOR INSERT
     WITH CHECK (user_id = auth.uid());
   ```

4. **Set Up Database Monitoring**
   - Go to Database → Logs
   - Enable query logging
   - Set up alerts for slow queries

5. **Get Production Credentials**
   - Project URL: `https://your-project.supabase.co`
   - Anon Key: `eyJ...` (for frontend)
   - Service Role Key: `eyJ...` (for backend only)

### Step 10.2: Deploy Hugging Face Space to Production

1. **Upgrade Space Hardware (Optional)**
   - Go to Space Settings
   - Upgrade to T4 GPU if available (better for Ollama)
   - Or keep CPU Basic for cost savings

2. **Update Production Environment Variables**

In Hugging Face Space Settings, update:

```env
# Supabase Production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key  # Use service role for backend

# Ollama
OLLAMA_BASE_URL=http://localhost:11434

# Telegram
TELEGRAM_BOT_TOKEN=your-production-bot-token

# Security - CRITICAL
ALLOWED_ORIGINS=https://nexus-os.com,https://www.nexus-os.com

# Logging
LOG_LEVEL=INFO  # Use DEBUG for troubleshooting
```

3. **Update CORS for Production**

Update `hf-space/app.py`:

```python
# Update CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://nexus-os.com",
        "https://www.nexus-os.com",
        "https://your-username.github.io"  # If using GitHub Pages
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
```

4. **Set Up Space Secrets**
   - Mark all sensitive variables as "Secret"
   - Never log or print secrets
   - Rotate keys if accidentally exposed

5. **Deploy to Hugging Face**
   ```bash
   cd hf-space
   git add .
   git commit -m "Production deployment"
   git push origin main
   ```

6. **Verify Deployment**
   - Monitor build logs
   - Wait for "Space is running" status
   - Test `/health` endpoint
   - Verify Telegram bot is running

### Step 10.3: Deploy Next.js to Production

#### Option A: Deploy to Vercel (Recommended)

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy Project**
   ```bash
   cd /home/z/my-project
   vercel
   ```

   Follow the prompts:
   - Set up and deploy? **Y**
   - Which scope? **Your account**
   - Link to existing project? **N**
   - Project name: **nexus-os**
   - Directory: **./**
   - Override settings? **N**

4. **Set Up Production Environment Variables in Vercel**

   Go to Vercel Dashboard → Project → Settings → Environment Variables

   Add:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   HUGGINGFACE_API_URL=https://your-space.hf.space
   NEXT_PUBLIC_APP_URL=https://nexus-os.com
   ```

5. **Configure Custom Domain**

   In Vercel Dashboard:
   - Go to Settings → Domains
   - Add domain: `nexus-os.com`
   - Follow DNS instructions provided

6. **Configure DNS**

   Add to your domain's DNS settings:

   ```
   Type: CNAME
   Name: @ (or nexus-os for subdomain)
   Value: cname.vercel-dns.com
   ```

7. **Wait for SSL Certificate**
   - Vercel automatically provisions SSL
   - Wait for certificate to be issued (usually 5-10 minutes)
   - Verify: Visit `https://nexus-os.com`

#### Option B: Deploy to Netlify

1. **Build Project**
   ```bash
   cd /home/z/my-project
   npm run build
   ```

2. **Deploy to Netlify**
   ```bash
   npm i -g netlify-cli
   netlify login
   netlify deploy --prod --dir=.next
   ```

3. **Configure Environment Variables in Netlify Dashboard**

4. **Set Up Custom Domain**

### Step 10.4: Configure Telegram Bot Webhook (Optional)

For faster response times, set up a webhook:

```bash
# Set webhook
curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://your-space.hf.space/telegram/webhook"

# Check webhook status
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"

# Delete webhook (to use polling instead)
curl -X POST "https://api.telegram.org/bot<TOKEN>/deleteWebhook"
```

**Note:** Webhooks require your Hugging Face Space to have a public HTTPS URL with valid SSL.

### Step 10.5: Configure Monitoring

1. **Set Up Uptime Monitoring**

   Use services like:
   - UptimeRobot (free)
   - Pingdom
   - Better Uptime

   Monitor:
   - `https://nexus-os.com` (frontend)
   - `https://your-space.hf.space/health` (backend health)
   - `https://your-project.supabase.co` (database)

2. **Set Up Error Tracking**

   If using Sentry:
   ```bash
   # Verify Sentry is working in production
   # Check Sentry dashboard for errors
   ```

3. **Set Up Analytics (Optional)**

   Add Google Analytics to `src/app/layout.tsx`:
   ```typescript
   <Script
     src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"
     strategy="afterInteractive"
   />
   <Script id="google-analytics" strategy="afterInteractive">
     {`
       window.dataLayer = window.dataLayer || [];
       function gtag(){dataLayer.push(arguments);}
       gtag('js', new Date());
       gtag('config', 'G-XXXXXXXXXX');
     `}
   </Script>
   ```

### Step 10.6: Perform Smoke Tests

Create and run `/home/z/my-project/smoke-tests.sh`:

```bash
#!/bin/bash

# Nexus OS Production Smoke Tests
echo "🧪 Running Production Smoke Tests..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

FRONTEND_URL="https://nexus-os.com"
BACKEND_URL="https://your-space.hf.space"

# Test 1: Frontend is accessible
echo "Test 1: Frontend Accessibility"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $FRONTEND_URL)
if [ $STATUS -eq 200 ]; then
    echo -e "${GREEN}✅ PASS${NC} - Frontend is accessible (HTTP $STATUS)"
else
    echo -e "${RED}❌ FAIL${NC} - Frontend returned HTTP $STATUS"
fi
echo ""

# Test 2: Backend Health Check
echo "Test 2: Backend Health"
HEALTH=$(curl -s $BACKEND_URL/health)
if [[ $HEALTH == *"healthy"* ]]; then
    echo -e "${GREEN}✅ PASS${NC} - Backend is healthy"
else
    echo -e "${RED}❌ FAIL${NC} - Backend health check failed"
fi
echo ""

# Test 3: API Proxy - Tasks
echo "Test 3: Tasks API"
TASKS=$(curl -s $FRONTEND_URL/api/proxy/tasks)
if [[ $TASKS == *"[]"* ]] || [[ $TASKS == *"title"* ]]; then
    echo -e "${GREEN}✅ PASS${NC} - Tasks API responding"
else
    echo -e "${RED}❌ FAIL${NC} - Tasks API error"
fi
echo ""

# Test 4: API Proxy - Chat
echo "Test 4: Chat API"
CHAT_RESPONSE=$(curl -s -X POST $FRONTEND_URL/api/proxy/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "test"}')
if [[ $CHAT_RESPONSE == *"response"* ]] || [[ $CHAT_RESPONSE == *"error"* ]]; then
    echo -e "${GREEN}✅ PASS${NC} - Chat API responding"
else
    echo -e "${RED}❌ FAIL${NC} - Chat API error"
fi
echo ""

echo "🧪 Smoke Tests Complete!"
```

Run tests:
```bash
chmod +x smoke-tests.sh
./smoke-tests.sh
```

### Step 10.7: Create Rollback Plan

Document rollback procedures in `/home/z/my-project/ROLLBACK.md`:

```markdown
# Rollback Plan

## If Frontend Deployment Fails

### Vercel Rollback
1. Go to Vercel Dashboard → Deployments
2. Find previous successful deployment
3. Click "..." → "Promote to Production"
4. Verify site is working

## If Backend Deployment Fails

### Hugging Face Space Rollback
1. Go to Space Settings → History
2. Find previous commit
3. Click "Revert this commit"
4. Space will rebuild with previous version

## If Database Migration Fails

### Supabase Rollback
1. Go to Database → Backups
2. Select backup before migration
3. Click "Restore"
4. Verify data integrity

## Complete System Rollback

If everything fails:
1. Revert frontend to previous version
2. Revert backend to previous version
3. Restore database from backup
4. Test all functionality
5. Notify users of downtime
```

---

## ✅ Production Deployment Checklist

### Pre-Deployment

- [ ] All tests passing
- [ ] Security audit completed
- [ ] Performance optimized
- [ ] Backups enabled
- [ ] Monitoring configured
- [ ] Documentation updated

### Deployment

- [ ] Supabase production-ready
- [ ] Hugging Face Space deployed
- [ ] Next.js deployed
- [ ] Custom domain configured
- [ ] SSL certificates active
- [ ] Environment variables set
- [ ] CORS configured

### Post-Deployment

- [ ] Smoke tests passing
- [ ] Monitoring active
- [ ] Errors being tracked
- [ ] Uptime monitoring configured
- [ ] Rollback plan documented
- [ ] Team notified

---

## 📋 Deliverables

After completing this step, you should have:

1. **Production Deployment**
   - Next.js live at custom domain
   - Hugging Face Space running
   - Supabase database production-ready
   - Telegram bot operational

2. **Monitoring Setup**
   - Uptime monitoring active
   - Error tracking configured
   - Logs being collected

3. **Documentation**
   - Rollback plan documented
   - Deployment procedures documented
   - Monitoring alerts configured

---

## 🎉 Migration Complete!

Congratulations! You have successfully migrated Nexus OS from a local SQLite setup to a production-ready cloud architecture with:

✅ **Next.js 16 Frontend** - Deployed to Vercel with custom domain
✅ **Hugging Face Space Backend** - LangChain + Ollama + Telegram
✅ **Supabase Database** - PostgreSQL with RLS and backups
✅ **Telegram Bot** - Mobile accessibility
✅ **Full CRUD Operations** - Tasks, Events, Transactions
✅ **AI-Powered** - Natural language interface
✅ **Secure** - Environment variables, RLS, input validation
✅ **Performant** - Caching, optimization, monitoring
✅ **Scalable** - Cloud-based architecture

---

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Hugging Face Spaces Documentation](https://huggingface.co/docs/hub/spaces)
- [Next.js Deployment Documentation](https://nextjs.org/docs/deployment)
- [Vercel Documentation](https://vercel.com/docs)
- [Telegram Bot API](https://core.telegram.org/bots/api)

---

## 🚀 Future Enhancements

Consider adding:
- [ ] Email integration (discussed earlier)
- [ ] File attachments support
- [ ] Advanced analytics dashboard
- [ ] Multi-user support with authentication
- [ ] Mobile app (React Native)
- [ ] Voice commands (using ASR/TTS)

---

*Migration Completed: [DATE]*
*Documentation Version: 1.0*
*Status: ✅ Production Ready*
