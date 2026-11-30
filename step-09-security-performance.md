# Step 09: Security & Performance Review

## 📋 Overview

Comprehensive security audit and performance optimization to ensure the Nexus OS system is production-ready, secure, and performant.

## 🎯 Objectives

- ✅ Review and enhance security measures
- ✅ Optimize database queries
- ✅ Implement caching strategies
- ✅ Add monitoring and logging
- ✅ Review and optimize API performance
- ✅ Document security best practices

## ⏱️ Estimated Time: 3-4 hours

---

## 🔒 Security Review

### 9.1 Environment Variables Security

**Checklist:**
- [ ] All secrets stored in environment variables
- [ ] No hardcoded credentials in code
- [ ] `.env` files in `.gitignore`
- [ ] Different keys for dev/staging/production
- [ ] Keys rotated regularly

**Action Items:**

1. **Verify `.gitignore`**
```bash
cat .gitignore | grep -E "(\.env|key|secret|token)"
```

Should include:
```
.env
.env.local
.env.*.local
*.key
*.pem
```

2. **Audit Code for Secrets**
```bash
# Search for potential secrets
grep -r "password\|secret\|token\|api_key" src/ --include="*.ts" --include="*.tsx"
```

### 9.2 Database Security

**Supabase Security Checklist:**
- [ ] Row Level Security (RLS) enabled on all tables
- [ ] Service role key only used on server
- [ ] Anon key used on client
- [ ] Connection strings use SSL
- [ ] No public tables with sensitive data

**Review RLS Policies:**

Run in Supabase SQL Editor:
```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Review policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

### 9.3 API Security

**CORS Configuration:**

Update `hf-space/app.py`:
```python
# In production, restrict origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://yourdomain.com",
        "https://www.yourdomain.com"
    ],  # NOT "*" in production
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
```

**Rate Limiting:**

Add to `hf-space/app.py`:
```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.post("/api/chat/completions")
@limiter.limit("10/minute")  # 10 requests per minute per IP
async def chat_completion(request: ChatRequest):
    # ... existing code
```

Install dependency:
```bash
echo "slowapi==0.1.9" >> hf-space/requirements.txt
```

**Input Validation:**

Add to `hf-space/app.py`:
```python
from pydantic import validator

class ChatRequest(BaseModel):
    message: str
    chat_history: Optional[List[Dict[str, str]]] = None

    @validator('message')
    def validate_message(cls, v):
        if not v or not v.strip():
            raise ValueError('Message cannot be empty')
        if len(v) > 4000:  # Reasonable limit
            raise ValueError('Message too long')
        # Basic XSS prevention
        if '<script' in v.lower():
            raise ValueError('Invalid characters in message')
        return v.strip()
```

### 9.4 Telegram Bot Security

**Checklist:**
- [ ] Bot token is secret
- [ ] User authentication in place
- [ ] Sensitive operations require confirmation
- [ ] No private data exposed in messages

**Add User Whitelist (Optional):**

Create `hf-space/config/settings.py` update:
```python
class Settings(BaseSettings):
    # ... existing settings
    allowed_telegram_users: str = ""  # Comma-separated user IDs

    class Config:
        env_file = ".env"
        case_sensitive = False
```

Update `hf-space/telegram/bot.py`:
```python
def _is_user_allowed(self, user_id: int) -> bool:
    """Check if user is allowed to use the bot."""
    if not settings.allowed_telegram_users:
        return True  # Allow all if not configured

    allowed_ids = [int(uid) for uid in settings.allowed_telegram_users.split(',')]
    return user_id in allowed_ids

async def start_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not self._is_user_allowed(update.effective_user.id):
        await update.message.reply_text("Sorry, you are not authorized to use this bot.")
        return
    # ... existing code
```

---

## ⚡ Performance Optimization

### 9.5 Database Optimization

**Review Indexes:**

Run in Supabase SQL Editor:
```sql
-- Check existing indexes
SELECT indexname, tablename
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM tasks WHERE status = 'pending';
EXPLAIN ANALYZE SELECT * FROM transactions WHERE date >= '2024-01-01';
```

**Add Missing Indexes if needed:**
```sql
-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_status_created
ON tasks(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_type_date
ON transactions(type, date DESC);

CREATE INDEX IF NOT EXISTS idx_events_date_type
ON events(date, type);
```

### 9.6 API Response Caching

**Implement Response Caching in Next.js:**

Create `/src/lib/cache.ts`:
```typescript
// Simple in-memory cache (use Redis for production)
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 60 * 1000; // 1 minute

export function getCache(key: string): any | null {
  const item = cache.get(key);
  if (!item) return null;

  if (Date.now() - item.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }

  return item.data;
}

export function setCache(key: string, data: any): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export function clearCache(pattern?: string): void {
  if (!pattern) {
    cache.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
}
```

Update `/src/app/api/proxy/tasks/route.ts`:
```typescript
import { getCache, setCache } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const cacheKey = `tasks:${request.url}`;
    const cached = getCache(cacheKey);

    if (cached) {
      return NextResponse.json(cached);
    }

    // ... existing fetch logic

    setCache(cacheKey, data);
    return NextResponse.json(data);
  } catch (error) {
    // ... error handling
  }
}
```

### 9.7 Frontend Optimization

**Implement React Query for Data Fetching:**

```bash
npm install @tanstack/react-query
```

Create `/src/lib/query-client.ts`:
```typescript
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      cacheTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});
```

### 9.8 Image and Asset Optimization

**Update `next.config.js`:**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [],
    formats: ['image/avif', 'image/webp'],
  },
  compress: true,
  swcMinify: true,
};

module.exports = nextConfig;
```

---

## 📊 Monitoring & Logging

### 9.9 Backend Logging

**Enhance Logging in Hugging Face Space:**

Create `hf-space/utils/logger.py`:
```python
import logging
import sys
from datetime import datetime

class CustomFormatter(logging.Formatter):
    """Custom log formatter with timestamps and colors."""

    grey = "\x1b[38;20m"
    blue = "\x1b[36;20m"
    yellow = "\x1b[33;20m"
    red = "\x1b[31;20m"
    bold_red = "\x1b[31;1m"
    reset = "\x1b[0m"

    def __init__(self):
        super().__init__()
        self.FORMATS = {
            logging.DEBUG: self.grey + "%(asctime)s - %(name)s - %(levelname)s - %(message)s" + self.reset,
            logging.INFO: self.blue + "%(asctime)s - %(name)s - %(levelname)s - %(message)s" + self.reset,
            logging.WARNING: self.yellow + "%(asctime)s - %(name)s - %(levelname)s - %(message)s" + self.reset,
            logging.ERROR: self.red + "%(asctime)s - %(name)s - %(levelname)s - %(message)s" + self.reset,
            logging.CRITICAL: self.bold_red + "%(asctime)s - %(name)s - %(levelname)s - %(message)s" + self.reset,
        }

    def format(self, record):
        log_fmt = self.FORMATS.get(record.levelno)
        formatter = logging.Formatter(log_fmt, datefmt='%Y-%m-%d %H:%M:%S')
        return formatter.format(record)

def setup_logger(name: str, level: int = logging.INFO):
    """Setup logger with custom formatter."""
    logger = logging.getLogger(name)
    logger.setLevel(level)

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(CustomFormatter())
    logger.addHandler(handler)

    return logger
```

Update `hf-space/app.py`:
```python
from utils.logger import setup_logger

logger = setup_logger(__name__)

@app.post("/api/chat/completions")
async def chat_completion(request: ChatRequest):
    logger.info(f"Chat request from user: {request.message[:50]}...")
    try:
        # ... existing code
        logger.info(f"Chat response generated in {response_time:.2f}s")
        return ChatResponse(response=response_text)
    except Exception as e:
        logger.error(f"Chat error: {str(e)}", exc_info=True)
        raise
```

### 9.10 Error Tracking

**Set Up Sentry (Optional):**

```bash
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

---

## ✅ Security & Performance Checklist

### Security

- [ ] Environment variables secured
- [ ] No hardcoded credentials
- [ ] RLS policies reviewed
- [ ] CORS restricted in production
- [ ] Rate limiting implemented
- [ ] Input validation in place
- [ ] HTTPS enforced
- [ ] Telegram bot secured

### Performance

- [ ] Database indexes optimized
- [ ] Query performance analyzed
- [ ] Response caching implemented
- [ ] Frontend optimized
- [ ] Assets compressed
- [ ] Lazy loading where appropriate

### Monitoring

- [ ] Logging implemented
- [ ] Error tracking configured
- [ ] Performance metrics collected
- [ ] Alerts set up for critical issues

---

## 📋 Deliverables

After completing this step, you should have:

1. **Security Audit Report**
   - Vulnerabilities identified
   - Fixes implemented
   - Security best practices documented

2. **Performance Report**
   - Baseline metrics
   - Optimizations implemented
   - Performance improvements measured

3. **Monitoring Setup**
   - Logging configured
   - Error tracking in place
   - Alerts configured

---

## 🚀 Next Step

Proceed to **Step 10: Production Deployment**

[step-10-production-deployment.md](./step-10-production-deployment.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
