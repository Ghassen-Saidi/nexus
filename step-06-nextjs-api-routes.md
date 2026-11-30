# Step 06: Next.js API Routes - Proxy Layer

## 📋 Overview

Create API proxy routes in the Next.js application that forward requests to the Hugging Face Space backend, enabling the frontend to communicate with the LangChain + Ollama system.

## 🎯 Objectives

- ✅ Create proxy API route for chat
- ✅ Create proxy API routes for tasks
- ✅ Create proxy API routes for events
- ✅ Create proxy API routes for transactions
- ✅ Implement error handling
- ✅ Add retry logic

## ⏱️ Estimated Time: 2-3 hours

---

## 📝 Implementation Steps

### Step 6.1: Create Proxy Utilities

Create `/src/lib/api/proxy.ts`:

```typescript
const HUGGINGFACE_API_URL = process.env.HUGGINGFACE_API_URL || '';

export async function proxyRequest(
  endpoint: string,
  options: RequestInit = {},
  maxRetries = 3
): Promise<Response> {
  if (!HUGGINGFACE_API_URL) {
    throw new Error('HUGGINGFACE_API_URL is not configured');
  }

  const url = `${HUGGINGFACE_API_URL}${endpoint}`;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      // Don't retry client errors (4xx)
      if (response.status >= 400 && response.status < 500) {
        return response;
      }

      if (response.ok) {
        return response;
      }

      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      lastError = error as Error;
      console.warn(`Attempt ${attempt} failed for ${endpoint}:`, error);

      if (attempt < maxRetries) {
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  throw lastError || new Error('Request failed after retries');
}

export async function proxyGet(endpoint: string): Promise<any> {
  const response = await proxyRequest(endpoint, { method: 'GET' });
  return response.json();
}

export async function proxyPost(endpoint: string, data: any): Promise<any> {
  const response = await proxyRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.json();
}
```

### Step 6.2: Create Chat Proxy Route

Create `/src/app/api/proxy/chat/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, chatHistory } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Forward request to Hugging Face Space
    const response = await proxyRequest('/api/chat/completions', {
      method: 'POST',
      body: JSON.stringify({
        message,
        chat_history: chatHistory || [],
      }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      {
        error: 'Failed to get AI response',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
```

### Step 6.3: Create Tasks Proxy Route

Create `/src/app/api/proxy/tasks/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

// GET /api/proxy/tasks - Get all tasks
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');

    const filters: Record<string, string> = {};
    if (status) filters.status = status;
    if (priority) filters.priority = priority;

    const response = await proxyRequest('/api/direct/task', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'read',
        data: { filters },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data || []);
  } catch (error) {
    console.error('Get tasks error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tasks' },
      { status: 500 }
    );
  }
}

// POST /api/proxy/tasks - Create a new task
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await proxyRequest('/api/direct/task', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'create',
        data: body,
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Create task error:', error);
    return NextResponse.json(
      { error: 'Failed to create task' },
      { status: 500 }
    );
  }
}
```

Create `/src/app/api/proxy/tasks/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

// PUT /api/proxy/tasks/[id] - Update a task
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { id } = params;

    const response = await proxyRequest('/api/direct/task', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'update',
        data: { id, ...body },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Update task error:', error);
    return NextResponse.json(
      { error: 'Failed to update task' },
      { status: 500 }
    );
  }
}

// DELETE /api/proxy/tasks/[id] - Delete a task
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const response = await proxyRequest('/api/direct/task', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'delete',
        data: { id },
      }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete task error:', error);
    return NextResponse.json(
      { error: 'Failed to delete task' },
      { status: 500 }
    );
  }
}
```

### Step 6.4: Create Events Proxy Route

Create `/src/app/api/proxy/events/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const date = searchParams.get('date');

    const filters: Record<string, string> = {};
    if (type) filters.type = type;
    if (date) filters.date = date;

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'read',
        data: { filters },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data || []);
  } catch (error) {
    console.error('Get events error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'create',
        data: body,
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Create event error:', error);
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    );
  }
}
```

Create `/src/app/api/proxy/events/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { id } = params;

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'update',
        data: { id, ...body },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Update event error:', error);
    return NextResponse.json(
      { error: 'Failed to update event' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'delete',
        data: { id },
      }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete event error:', error);
    return NextResponse.json(
      { error: 'Failed to delete event' },
      { status: 500 }
    );
  }
}
```

### Step 6.5: Create Transactions Proxy Route

Create `/src/app/api/proxy/transactions/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');

    const filters: Record<string, string> = {};
    if (type) filters.type = type;
    if (category) filters.category = category;

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'read',
        data: { filters },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data || []);
  } catch (error) {
    console.error('Get transactions error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'create',
        data: body,
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    );
  }
}
```

Create `/src/app/api/proxy/transactions/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { id } = params;

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'update',
        data: { id, ...body },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Update transaction error:', error);
    return NextResponse.json(
      { error: 'Failed to update transaction' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'delete',
        data: { id },
      }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete transaction error:', error);
    return NextResponse.json(
      { error: 'Failed to delete transaction' },
      { status: 500 }
    );
  }
}
```

### Step 6.6: Update Environment Variables

Add to `/home/z/my-project/.env.local`:

```env
# Hugging Face Space API
HUGGINGFACE_API_URL=https://huggingface.co/spaces/[username]/nexus-backend
```

### Step 6.7: Test Proxy Routes

```bash
# Test chat endpoint
curl -X POST http://localhost:3000/api/proxy/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello"}'

# Test tasks GET
curl http://localhost:3000/api/proxy/tasks

# Test create task
curl -X POST http://localhost:3000/api/proxy/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Test from proxy", "priority": "medium"}'
```

---

## ✅ Validation Checklist

### Required Validation

- [ ] **Proxy utilities created**
  - [ ] proxyRequest function with retry logic
  - [ ] proxyGet and proxyPost helpers

- [ ] **Chat proxy working**
  - [ ] Can send messages
  - [ ] Receives responses from Hugging Face

- [ ] **Tasks proxy working**
  - [ ] GET returns tasks
  - [ ] POST creates tasks
  - [ ] PUT updates tasks
  - [ ] DELETE removes tasks

- [ ] **Events proxy working**
  - [ ] GET returns events
  - [ ] POST creates events
  - [ ] PUT updates events
  - [ ] DELETE removes events

- [ ] **Transactions proxy working**
  - [ ] GET returns transactions
  - [ ] POST creates transactions
  - [ ] PUT updates transactions
  - [ ] DELETE removes transactions

- [ ] **Error handling**
  - [ ] Errors are caught and logged
  - [ ] Appropriate error codes returned
  - [ ] Retry logic working

---

## 📋 Deliverables

After completing this step, you should have:

1. **Proxy Utilities**
   - Request retry logic
   - Error handling

2. **API Proxy Routes**
   - /api/proxy/chat
   - /api/proxy/tasks
   - /api/proxy/events
   - /api/proxy/transactions

3. **Environment Configuration**
   - HUGGINGFACE_API_URL configured

---

## 🚀 Next Step

Proceed to **Step 07: Frontend Components Update**

[step-07-frontend-update.md](./step-07-frontend-update.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
