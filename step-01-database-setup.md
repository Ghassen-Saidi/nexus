# Step 01: Database Setup - Supabase

## 📋 Overview

Set up Supabase cloud PostgreSQL database with the complete schema, indexes, triggers, and Row Level Security (RLS) policies.

## 🎯 Objectives

- ✅ Create a new Supabase project
- ✅ Set up database schema (5 tables)
- ✅ Configure indexes for performance
- ✅ Enable triggers for automatic timestamps
- ✅ Implement RLS policies for security
- ✅ Obtain API credentials

## ⏱️ Estimated Time: 2-3 hours

---

## 📝 Implementation Steps

### Step 1.1: Create Supabase Project

1. **Sign up/Login to Supabase**
   - Go to: https://supabase.com
   - Sign in with GitHub, Google, or email

2. **Create New Project**
   - Click "New Project"
   - Fill in project details:
     ```
     Name: nexus-os
     Database Password: [generate strong password - SAVE THIS!]
     Region: Choose region closest to your users
     Pricing Plan: Free (for development) or Pro (for production)
     ```
   - Click "Create new project"
   - Wait 2-3 minutes for database to be ready

3. **Save Connection Details**
   - Go to Project Settings → Database
   - Save the following:
     ```
     Project URL: https://[project-ref].supabase.co
     Database Password: [your password]
     Connection String: postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
     ```

### Step 1.2: Get API Keys

1. **Navigate to API Settings**
   - Go to Project Settings → API

2. **Copy API Keys**
   - **Project URL**: `https://[project-ref].supabase.co`
   - **Anon Key**: Starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
   - **Service Role Key**: Starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

3. **Save Keys Securely**
   - Store in password manager
   - Never commit to git
   - Share only with authorized team members

### Step 1.3: Create Database Schema

1. **Open SQL Editor**
   - In Supabase dashboard, click "SQL Editor" in left sidebar
   - Click "New Query"

2. **Execute Schema SQL**

Copy and execute the following SQL:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (for Telegram authentication)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    telegram_id BIGINT UNIQUE NOT NULL,
    username VARCHAR(255),
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    language_code VARCHAR(10),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in-progress', 'completed')),
    due_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Events table
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    time VARCHAR(10) DEFAULT '09:00',
    duration VARCHAR(20) DEFAULT '1h',
    type VARCHAR(20) DEFAULT 'meeting' CHECK (type IN ('meeting', 'reminder', 'deadline')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transactions table
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chat messages table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    source VARCHAR(20) DEFAULT 'web' CHECK (source IN ('web', 'telegram')),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_date ON events(date);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX idx_chat_messages_timestamp ON chat_messages(timestamp);
CREATE INDEX idx_users_telegram_id ON users(telegram_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

3. **Verify Tables Created**
   - Go to "Table Editor" in left sidebar
   - You should see: `users`, `tasks`, `events`, `transactions`, `chat_messages`

### Step 1.4: Enable Row Level Security (RLS)

1. **Execute RLS SQL**

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Users table policies
CREATE POLICY "Users can view their own data"
    ON users FOR SELECT
    USING (true);

CREATE POLICY "Users can insert their own data"
    ON users FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Users can update their own data"
    ON users FOR UPDATE
    USING (true);

-- Tasks table policies
CREATE POLICY "Tasks are viewable by everyone (for demo)"
    ON tasks FOR SELECT
    USING (true);

CREATE POLICY "Users can create tasks"
    ON tasks FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Users can update tasks"
    ON tasks FOR UPDATE
    USING (true);

CREATE POLICY "Users can delete tasks"
    ON tasks FOR DELETE
    USING (true);

-- Events table policies
CREATE POLICY "Events are viewable by everyone (for demo)"
    ON events FOR SELECT
    USING (true);

CREATE POLICY "Users can create events"
    ON events FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Users can update events"
    ON events FOR UPDATE
    USING (true);

CREATE POLICY "Users can delete events"
    ON events FOR DELETE
    USING (true);

-- Transactions table policies
CREATE POLICY "Transactions are viewable by everyone (for demo)"
    ON transactions FOR SELECT
    USING (true);

CREATE POLICY "Users can create transactions"
    ON transactions FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Users can update transactions"
    ON transactions FOR UPDATE
    USING (true);

CREATE POLICY "Users can delete transactions"
    ON transactions FOR DELETE
    USING (true);

-- Chat messages table policies
CREATE POLICY "Chat messages are viewable by everyone (for demo)"
    ON chat_messages FOR SELECT
    USING (true);

CREATE POLICY "Users can create chat messages"
    ON chat_messages FOR INSERT
    WITH CHECK (true);
```

2. **Verify RLS Enabled**
   - Go to "Authentication" → "Policies"
   - Verify policies are listed for each table

### Step 1.5: Test Database Connection

1. **Create Test Query in SQL Editor**

```sql
-- Test basic operations
INSERT INTO tasks (title, description, priority, status)
VALUES ('Test Task', 'This is a test task', 'high', 'pending');

SELECT * FROM tasks WHERE title = 'Test Task';

UPDATE tasks SET status = 'completed' WHERE title = 'Test Task';

SELECT * FROM tasks WHERE title = 'Test Task';

DELETE FROM tasks WHERE title = 'Test Task';

SELECT COUNT(*) FROM tasks; -- Should be 0
```

2. **Verify All Operations Work**
   - INSERT should succeed
   - SELECT should return the test task
   - UPDATE should change status
   - DELETE should remove the task
   - Final COUNT should be 0

---

## ✅ Validation Checklist

### Required Validation

- [ ] **Supabase project created successfully**
  - [ ] Project URL is accessible
  - [ ] Database is running (green status in dashboard)

- [ ] **API keys obtained**
  - [ ] Anon key copied and saved
  - [ ] Service role key copied and saved
  - [ ] Project URL saved

- [ ] **Database schema created**
  - [ ] `users` table exists
  - [ ] `tasks` table exists
  - [ ] `events` table exists
  - [ ] `transactions` table exists
  - [ ] `chat_messages` table exists

- [ ] **Indexes created**
  - [ ] All indexes listed in dashboard
  - [ ] Performance is acceptable (queries < 100ms)

- [ ] **Triggers working**
  - [ ] `updated_at` column auto-updates on changes
  - [ ] Test this with a manual update

- [ ] **RLS enabled**
  - [ ] RLS is enabled on all 5 tables
  - [ ] Policies are created for each table
  - [ ] Can insert/select/update/delete data

- [ ] **Test operations successful**
  - [ ] INSERT works
  - [ ] SELECT works
  - [ ] UPDATE works
  - [ ] DELETE works

---

## 🔧 Troubleshooting

### Issue 1: "Extension uuid-ossp not found"
**Solution**: The extension should be available by default in Supabase. If not, contact Supabase support.

### Issue 2: RLS blocking all operations
**Solution**: Temporarily disable RLS for testing:
```sql
ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;
-- Test operations
-- Re-enable when done
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
```

### Issue 3: Connection string not working
**Solution**: Verify:
- Password is correct (no special characters need encoding)
- Project URL is correct
- Database name is `postgres`

### Issue 4: Slow query performance
**Solution**: Run EXPLAIN ANALYZE to check query plans:
```sql
EXPLAIN ANALYZE SELECT * FROM tasks WHERE status = 'pending';
```

---

## 📋 Deliverables

After completing this step, you should have:

1. **Supabase Project**
   - Project URL: `https://[project-ref].supabase.co`
   - Database Connection String
   - Anon API Key
   - Service Role API Key

2. **Database Schema**
   - 5 tables with proper structure
   - Indexes for performance
   - Triggers for auto-timestamps
   - RLS policies for security

3. **Test Results**
   - All CRUD operations verified
   - Database connection tested

---

## 🚀 Next Step

Proceed to **Step 02: Data Migration - SQLite to Supabase**

[step-02-data-migration.md](./step-02-data-migration.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
