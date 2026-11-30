# Step 03: Hugging Face Space - Backend Setup

## 📋 Overview

Set up a Hugging Face Space with FastAPI backend, Ollama integration, and prepare it for LangChain tools and Telegram bot.

## 🎯 Objectives

- ✅ Create Hugging Face Space
- ✅ Set up FastAPI application
- ✅ Configure Ollama with Llama3 model
- ✅ Set up Supabase connection
- ✅ Configure environment variables
- ✅ Test basic endpoints

## ⏱️ Estimated Time: 3-4 hours

---

## 📝 Implementation Steps

### Step 3.1: Create Hugging Face Space

1. **Sign in to Hugging Face**
   - Go to: https://huggingface.co
   - Sign in or create account

2. **Create New Space**
   - Click "Create new Space"
   - Fill in details:
     ```
     Space Name: nexus-backend (or your preferred name)
     License: MIT
     Space SDK: Docker
     Hardware: CPU Basic (Free) or T4 GPU (if available)
     Visibility: Private (for development), Public (for production)
     ```

3. **Note Space Details**
   - Space URL: `https://huggingface.co/spaces/[username]/nexus-backend`
   - This will be your HUGGINGFACE_API_URL

### Step 3.2: Prepare Local Directory Structure

Create the following directory structure locally for testing:

```bash
mkdir -p hf-space/{tools,database,telegram,config}
cd hf-space
```

The structure should be:
```
hf-space/
├── app.py
├── requirements.txt
├── Dockerfile
├── README.md
├── .env.example
├── tools/
│   ├── __init__.py
│   ├── task_tool.py
│   ├── finance_tool.py
│   ├── calendar_tool.py
│   └── query_tool.py
├── database/
│   ├── __init__.py
│   └── supabase_client.py
├── telegram/
│   ├── __init__.py
│   ├── bot.py
│   └── handlers.py
└── config/
    ├── __init__.py
    └── settings.py
```

### Step 3.3: Create Requirements File

Create `hf-space/requirements.txt`:

```txt
# FastAPI and Server
fastapi==0.104.1
uvicorn[standard]==0.24.0
python-multipart==0.0.6

# LangChain
langchain==0.1.0
langchain-community==0.0.10
langchain-ollama==0.0.1

# Supabase
supabase==2.3.4

# Telegram
python-telegram-bot==20.7

# Configuration
pydantic==2.5.0
pydantic-settings==2.1.0
python-dotenv==1.0.0

# HTTP Client
httpx==0.25.2

# Utilities
python-dateutil==2.8.2
```

### Step 3.4: Create Dockerfile

Create `hf-space/Dockerfile`:

```dockerfile
# Use Python 3.11 base image
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Ollama
RUN curl -fsSL https://ollama.ai/install.sh | sh

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pull Llama3 model
RUN ollama pull llama3

# Copy application code
COPY . .

# Expose port
EXPOSE 7860

# Create startup script
RUN echo '#!/bin/bash\n\
ollama serve &\n\
sleep 5\n\
uvicorn app:app --host 0.0.0.0 --port 7860' > /app/start.sh && \
chmod +x /app/start.sh

# Run the application
CMD ["/app/start.sh"]
```

### Step 3.5: Create Configuration Module

Create `hf-space/config/settings.py`:

```python
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Supabase
    supabase_url: str
    supabase_key: str

    # Ollama
    ollama_base_url: str = "http://localhost:11434"

    # Telegram
    telegram_bot_token: Optional[str] = None
    telegram_webhook_url: Optional[str] = None

    # Security
    allowed_origins: str = "*"

    # API
    api_title: str = "Nexus OS Backend"
    api_version: str = "1.0.0"

    class Config:
        env_file = ".env"
        case_sensitive = False
```

Create `hf-space/config/__init__.py`:

```python
from .settings import Settings

__all__ = ['Settings']
```

### Step 3.6: Create Database Client

Create `hf-space/database/supabase_client.py`:

```python
from supabase import create_client, Client
from typing import List, Dict, Any, Optional
from datetime import datetime


class SupabaseClient:
    """Supabase database client wrapper."""

    def __init__(self, url: str, key: str):
        self.client: Client = create_client(url, key)
        self.url = url

    def check_connection(self) -> bool:
        """Test the database connection."""
        try:
            response = self.client.table('tasks').select('id').limit(1).execute()
            return True
        except Exception as e:
            raise Exception(f"Database connection failed: {str(e)}")

    def get_tasks(self, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """Retrieve tasks with optional filters."""
        query = self.client.table('tasks').select('*')

        if filters:
            if 'status' in filters:
                query = query.eq('status', filters['status'])
            if 'priority' in filters:
                query = query.eq('priority', filters['priority'])

        response = query.order('created_at', desc=True).execute()
        return response.data

    def create_task(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new task."""
        response = self.client.table('tasks').insert(data).execute()
        return response.data[0]

    def update_task(self, task_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Update an existing task."""
        response = self.client.table('tasks').update(data).eq('id', task_id).execute()
        return response.data[0]

    def delete_task(self, task_id: str) -> bool:
        """Delete a task."""
        self.client.table('tasks').delete().eq('id', task_id).execute()
        return True

    def get_events(self, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """Retrieve events with optional filters."""
        query = self.client.table('events').select('*')

        if filters:
            if 'type' in filters:
                query = query.eq('type', filters['type'])

        response = query.order('date', asc=True).execute()
        return response.data

    def create_event(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new event."""
        response = self.client.table('events').insert(data).execute()
        return response.data[0]

    def update_event(self, event_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Update an existing event."""
        response = self.client.table('events').update(data).eq('id', event_id).execute()
        return response.data[0]

    def delete_event(self, event_id: str) -> bool:
        """Delete an event."""
        self.client.table('events').delete().eq('id', event_id).execute()
        return True

    def get_transactions(self, filters: Optional[Dict[str, Any]] = None) -> List[Dict[str, Any]]:
        """Retrieve transactions with optional filters."""
        query = self.client.table('transactions').select('*')

        if filters:
            if 'type' in filters:
                query = query.eq('type', filters['type'])
            if 'category' in filters:
                query = query.eq('category', filters['category'])

        response = query.order('date', desc=True).execute()
        return response.data

    def create_transaction(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new transaction."""
        response = self.client.table('transactions').insert(data).execute()
        return response.data[0]

    def update_transaction(self, transaction_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Update an existing transaction."""
        response = self.client.table('transactions').update(data).eq('id', transaction_id).execute()
        return response.data[0]

    def delete_transaction(self, transaction_id: str) -> bool:
        """Delete a transaction."""
        self.client.table('transactions').delete().eq('id', transaction_id).execute()
        return True

    def get_user_by_telegram_id(self, telegram_id: int) -> Optional[Dict[str, Any]]:
        """Get user by Telegram ID."""
        response = self.client.table('users').select('*').eq('telegram_id', telegram_id).execute()
        return response.data[0] if response.data else None

    def create_user(self, telegram_id: int, username: Optional[str] = None) -> Dict[str, Any]:
        """Create a new user."""
        data = {
            'telegram_id': telegram_id,
            'username': username,
            'created_at': datetime.utcnow().isoformat()
        }
        response = self.client.table('users').insert(data).execute()
        return response.data[0]
```

Create `hf-space/database/__init__.py`:

```python
from .supabase_client import SupabaseClient

__all__ = ['SupabaseClient']
```

### Step 3.7: Create Basic FastAPI Application

Create `hf-space/app.py`:

```python
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from config.settings import Settings
from database.supabase_client import SupabaseClient

# Initialize FastAPI app
app = FastAPI(
    title="Nexus OS Backend",
    version="1.0.0",
    description="AI-powered productivity backend with LangChain + Ollama"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize settings
settings = Settings()

# Initialize Supabase client
supabase = SupabaseClient(settings.supabase_url, settings.supabase_key)

# Request/Response models
class HealthResponse(BaseModel):
    status: str
    database: str
    message: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    chat_history: Optional[List[Dict[str, str]]] = None

class ChatResponse(BaseModel):
    response: str
    timestamp: str


@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint with service information."""
    return {
        "status": "online",
        "service": "Nexus OS Backend",
        "version": "1.0.0"
    }


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    try:
        # Test Supabase connection
        supabase.check_connection()
        return HealthResponse(
            status="healthy",
            database="connected",
            message="All systems operational"
        )
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Health check failed: {str(e)}")


@app.post("/api/chat/completions", response_model=ChatResponse)
async def chat_completion(request: ChatRequest):
    """
    Basic chat endpoint (will be enhanced with LangChain in next step).
    Currently returns a simple response for testing.
    """
    from datetime import datetime

    try:
        # Simple echo response for now
        response_text = f"Received: {request.message}. LangChain integration coming in next step!"

        return ChatResponse(
            response=response_text,
            timestamp=datetime.utcnow().isoformat()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {str(e)}")


@app.post("/api/direct/task")
async def direct_task_operation(operation: str, data: Dict[str, Any]):
    """Direct task operations endpoint."""
    try:
        if operation == "create":
            result = supabase.create_task(data)
        elif operation == "read":
            result = supabase.get_tasks(data.get('filters'))
        elif operation == "update":
            task_id = data.pop('id')
            result = supabase.update_task(task_id, data)
        elif operation == "delete":
            result = supabase.delete_task(data['id'])
        else:
            raise ValueError(f"Unknown operation: {operation}")

        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7860)
```

### Step 3.8: Create Environment Template

Create `hf-space/.env.example`:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key

# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434

# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_WEBHOOK_URL=https://your-space.hf.space/telegram/webhook

# Security
ALLOWED_ORIGINS=*
```

### Step 3.9: Create README

Create `hf-space/README.md`:

```markdown
# Nexus OS Backend

AI-powered productivity backend with LangChain + Ollama + Supabase.

## Features

- 🤖 LangChain integration with Ollama (Llama3)
- 💾 Supabase PostgreSQL database
- 🤖 Telegram bot integration
- 🚀 FastAPI backend
- 🔒 Row Level Security

## Setup

1. Set environment variables in Hugging Face Space settings
2. The application will start automatically
3. Ollama and Llama3 are installed via Docker

## Endpoints

- `GET /` - Service information
- `GET /health` - Health check
- `POST /api/chat/completions` - AI chat
- `POST /api/direct/task` - Task operations

## License

MIT
```

### Step 3.10: Upload to Hugging Face

1. **Commit Files Locally**
```bash
cd hf-space
git init
git add .
git commit -m "Initial commit: Nexus OS backend"
```

2. **Push to Hugging Face**

```bash
git remote add origin https://huggingface.co/spaces/[your-username]/nexus-backend
git branch -M main
git push -u origin main
```

Or use the Hugging Face web interface to upload files.

### Step 3.11: Configure Environment Variables in Hugging Face

1. **Go to Space Settings**
   - Navigate to your Space on Hugging Face
   - Click "Settings" tab
   - Scroll to "Variables and secrets"

2. **Add Environment Variables**

Click "New variable" and add:

```
SUPABASE_URL = https://your-project.supabase.co
SUPABASE_KEY = your-service-role-key
OLLAMA_BASE_URL = http://localhost:11434
ALLOWED_ORIGINS = *
```

Mark sensitive variables as "Secret".

### Step 3.12: Test Deployment

1. **Monitor Build Logs**
   - Watch the build logs in Hugging Face
   - Wait for Ollama to download Llama3 (may take 5-10 minutes)

2. **Test Health Endpoint**

```bash
curl https://huggingface.co/spaces/[username]/nexus-backend/health
```

Expected response:
```json
{
  "status": "healthy",
  "database": "connected",
  "message": "All systems operational"
}
```

3. **Test Chat Endpoint**

```bash
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, Nexus!"}'
```

4. **Test Direct Task Operation**

```bash
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/direct/task \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "create",
    "data": {
      "title": "Test Task from Hugging Face",
      "priority": "high",
      "status": "pending"
    }
  }'
```

---

## ✅ Validation Checklist

### Required Validation

- [ ] **Hugging Face Space created**
  - [ ] Space is accessible
  - [ ] Build completes successfully

- [ ] **Ollama installed**
  - [ ] Ollama service running
  - [ ] Llama3 model downloaded

- [ ] **Supabase connection working**
  - [ ] Health check passes
  - [ ] Can connect to database

- [ ] **Basic endpoints working**
  - [ ] `/` returns service info
  - [ ] `/health` returns healthy status
  - [ ] `/api/chat/completions` accepts requests
  - [ ] `/api/direct/task` can create tasks

- [ ] **Environment variables configured**
  - [ ] SUPABASE_URL set
  - [ ] SUPABASE_KEY set
  - [ ] Variables marked as secret

- [ ] **File structure correct**
  - [ ] All Python files present
  - [ ] requirements.txt uploaded
  - [ ] Dockerfile uploaded

---

## 🔧 Troubleshooting

### Issue 1: Build fails with Ollama installation error
**Solution**: Check Dockerfile syntax, ensure curl is available in base image.

### Issue 2: "Database connection failed"
**Solution**: Verify SUPABASE_URL and SUPABASE_KEY are correct and database is running.

### Issue 3: Llama3 download timeout
**Solution**: This can take 5-10 minutes. Monitor build logs for progress.

### Issue 4: "Module not found" errors
**Solution**: Check requirements.txt, ensure all dependencies are listed.

### Issue 5: CORS errors when calling from Next.js
**Solution**: Update ALLOWED_ORIGINS with your Next.js domain.

---

## 📋 Deliverables

After completing this step, you should have:

1. **Hugging Face Space**
   - Deployed and running
   - Ollama + Llama3 installed
   - Basic FastAPI backend working

2. **Supabase Integration**
   - Connected to database
   - Health checks passing

3. **API Endpoints**
   - `/` - Service info
   - `/health` - Health check
   - `/api/chat/completions` - Chat (basic version)
   - `/api/direct/task` - Task operations

4. **Configuration**
   - Environment variables set
   - CORS configured

---

## 🚀 Next Step

Proceed to **Step 04: LangChain Tools Implementation**

[step-04-langchain-tools.md](./step-04-langchain-tools.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
