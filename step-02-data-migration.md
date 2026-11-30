# Step 02: Data Migration - SQLite to Supabase

## 📋 Overview

Migrate all existing data from the local SQLite database to the new Supabase PostgreSQL database, ensuring data integrity and validation.

## 🎯 Objectives

- ✅ Backup existing SQLite database
- ✅ Export data from SQLite
- ✅ Transform data to Supabase format
- ✅ Import data to Supabase
- ✅ Validate data integrity
- ✅ Update Prisma schema

## ⏱️ Estimated Time: 2-3 hours

---

## 📝 Implementation Steps

### Step 2.1: Backup SQLite Database

1. **Create Backup Directory**
```bash
cd /home/z/my-project
mkdir -p migrations/backups
```

2. **Backup SQLite Database**
```bash
# Copy database file
cp db/custom.db migrations/backups/custom.db.backup.$(date +%Y%m%d_%H%M%S)

# Verify backup
ls -lh migrations/backups/
```

3. **Verify Backup Integrity**
```bash
# Test backup can be opened
sqlite3 migrations/backups/custom.db.backup.* "SELECT COUNT(*) FROM Task;"
sqlite3 migrations/backups/custom.db.backup.* "SELECT COUNT(*) FROM Event;"
sqlite3 migrations/backups/custom.db.backup.* "SELECT COUNT(*) FROM Transaction;"
sqlite3 migrations/backups/custom.db.backup.* "SELECT COUNT(*) FROM ChatMessage;"
```

### Step 2.2: Export Data from SQLite

1. **Create Export Script**

Create file: `/home/z/my-project/migrations/export-sqlite.sh`

```bash
#!/bin/bash

# Configuration
DB_PATH="db/custom.db"
EXPORT_DIR="migrations/exports"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Create export directory
mkdir -p "$EXPORT_DIR"

echo "Exporting data from SQLite..."

# Export Tasks
sqlite3 "$DB_PATH" <<EOF
.mode json
.headers on
.output $EXPORT_DIR/tasks_$TIMESTAMP.json
SELECT
    id,
    title,
    description,
    priority,
    status,
    dueDate as due_date,
    createdAt as created_at,
    updatedAt as updated_at
FROM Task;
.quit
EOF

# Export Events
sqlite3 "$DB_PATH" <<EOF
.mode json
.headers on
.output $EXPORT_DIR/events_$TIMESTAMP.json
SELECT
    id,
    title,
    description,
    date,
    time,
    duration,
    type,
    createdAt as created_at,
    updatedAt as updated_at
FROM Event;
.quit
EOF

# Export Transactions
sqlite3 "$DB_PATH" <<EOF
.mode json
.headers on
.output $EXPORT_DIR/transactions_$TIMESTAMP.json
SELECT
    id,
    title,
    amount,
    category,
    type,
    date,
    createdAt as created_at,
    updatedAt as updated_at
FROM Transaction;
.quit
EOF

# Export Chat Messages
sqlite3 "$DB_PATH" <<EOF
.mode json
.headers on
.output $EXPORT_DIR/chat_messages_$TIMESTAMP.json
SELECT
    id,
    role,
    content,
    timestamp
FROM ChatMessage;
.quit
EOF

echo "Export complete! Files saved to: $EXPORT_DIR"
echo ""
echo "Exported files:"
ls -lh "$EXPORT_DIR/" | grep "$TIMESTAMP"
```

2. **Run Export Script**
```bash
chmod +x migrations/export-sqlite.sh
./migrations/export-sqlite.sh
```

3. **Verify Exported Files**
```bash
# Check JSON files are valid
cd migrations/exports
for file in *.json; do
    echo "Checking $file..."
    cat "$file" | head -c 1000
    echo ""
    echo "Records: $(cat "$file" | grep -o '"id"' | wc -l)"
    echo "---"
done
```

### Step 2.3: Create Migration Script

1. **Install Supabase Client**
```bash
cd /home/z/my-project
npm install @supabase/supabase-js --save
```

2. **Create Migration Script**

Create file: `/home/z/my-project/migrations/migrate-to-supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';
const EXPORT_DIR = './migrations/exports';

// Initialize Supabase client with service role key for full access
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface Task {
  id: string;
  title: string;
  description?: string;
  priority: string;
  status: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
}

interface Event {
  id: string;
  title: string;
  description?: string;
  date: string;
  time: string;
  duration: string;
  type: string;
  created_at: string;
  updated_at: string;
}

interface Transaction {
  id: string;
  title: string;
  amount: number;
  category: string;
  type: string;
  date: string;
  created_at: string;
  updated_at: string;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  timestamp: string;
}

async function migrateTasks() {
  console.log('📋 Migrating tasks...');

  // Find latest export file
  const files = fs.readdirSync(EXPORT_DIR)
    .filter(f => f.startsWith('tasks_') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.warn('⚠️  No task export files found');
    return 0;
  }

  const filePath = path.join(EXPORT_DIR, files[0]);
  const tasks: Task[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  console.log(`Found ${tasks.length} tasks to migrate`);

  let success = 0;
  let failed = 0;

  for (const task of tasks) {
    try {
      const { error } = await supabase.from('tasks').insert({
        id: task.id,
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        due_date: task.due_date ? new Date(task.due_date).toISOString() : null,
        created_at: new Date(task.created_at).toISOString(),
        updated_at: new Date(task.updated_at).toISOString(),
      });

      if (error) {
        console.error(`❌ Failed to migrate task ${task.id}:`, error.message);
        failed++;
      } else {
        success++;
      }
    } catch (err) {
      console.error(`❌ Error processing task ${task.id}:`, err);
      failed++;
    }
  }

  console.log(`✅ Tasks migration complete: ${success} succeeded, ${failed} failed`);
  return success;
}

async function migrateEvents() {
  console.log('📅 Migrating events...');

  const files = fs.readdirSync(EXPORT_DIR)
    .filter(f => f.startsWith('events_') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.warn('⚠️  No event export files found');
    return 0;
  }

  const filePath = path.join(EXPORT_DIR, files[0]);
  const events: Event[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  console.log(`Found ${events.length} events to migrate`);

  let success = 0;
  let failed = 0;

  for (const event of events) {
    try {
      const { error } = await supabase.from('events').insert({
        id: event.id,
        title: event.title,
        description: event.description,
        date: new Date(event.date).toISOString().split('T')[0],
        time: event.time,
        duration: event.duration,
        type: event.type,
        created_at: new Date(event.created_at).toISOString(),
        updated_at: new Date(event.updated_at).toISOString(),
      });

      if (error) {
        console.error(`❌ Failed to migrate event ${event.id}:`, error.message);
        failed++;
      } else {
        success++;
      }
    } catch (err) {
      console.error(`❌ Error processing event ${event.id}:`, err);
      failed++;
    }
  }

  console.log(`✅ Events migration complete: ${success} succeeded, ${failed} failed`);
  return success;
}

async function migrateTransactions() {
  console.log('💳 Migrating transactions...');

  const files = fs.readdirSync(EXPORT_DIR)
    .filter(f => f.startsWith('transactions_') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.warn('⚠️  No transaction export files found');
    return 0;
  }

  const filePath = path.join(EXPORT_DIR, files[0]);
  const transactions: Transaction[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  console.log(`Found ${transactions.length} transactions to migrate`);

  let success = 0;
  let failed = 0;

  for (const txn of transactions) {
    try {
      const { error } = await supabase.from('transactions').insert({
        id: txn.id,
        title: txn.title,
        amount: txn.amount,
        category: txn.category,
        type: txn.type,
        date: new Date(txn.date).toISOString().split('T')[0],
        created_at: new Date(txn.created_at).toISOString(),
        updated_at: new Date(txn.updated_at).toISOString(),
      });

      if (error) {
        console.error(`❌ Failed to migrate transaction ${txn.id}:`, error.message);
        failed++;
      } else {
        success++;
      }
    } catch (err) {
      console.error(`❌ Error processing transaction ${txn.id}:`, err);
      failed++;
    }
  }

  console.log(`✅ Transactions migration complete: ${success} succeeded, ${failed} failed`);
  return success;
}

async function migrateChatMessages() {
  console.log('💬 Migrating chat messages...');

  const files = fs.readdirSync(EXPORT_DIR)
    .filter(f => f.startsWith('chat_messages_') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.warn('⚠️  No chat message export files found');
    return 0;
  }

  const filePath = path.join(EXPORT_DIR, files[0]);
  const messages: ChatMessage[] = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  console.log(`Found ${messages.length} messages to migrate`);

  let success = 0;
  let failed = 0;

  for (const msg of messages) {
    try {
      const { error } = await supabase.from('chat_messages').insert({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.timestamp).toISOString(),
        source: 'web',
      });

      if (error) {
        console.error(`❌ Failed to migrate message ${msg.id}:`, error.message);
        failed++;
      } else {
        success++;
      }
    } catch (err) {
      console.error(`❌ Error processing message ${msg.id}:`, err);
      failed++;
    }
  }

  console.log(`✅ Chat messages migration complete: ${success} succeeded, ${failed} failed`);
  return success;
}

async function validateMigration() {
  console.log('\n🔍 Validating migration...');

  const tables = ['tasks', 'events', 'transactions', 'chat_messages'];

  for (const table of tables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error(`❌ Failed to validate ${table}:`, error.message);
    } else {
      console.log(`✅ ${table}: ${count} records`);
    }
  }
}

async function main() {
  console.log('🚀 Starting data migration to Supabase...\n');

  try {
    const taskCount = await migrateTasks();
    const eventCount = await migrateEvents();
    const txnCount = await migrateTransactions();
    const messageCount = await migrateChatMessages();

    console.log('\n' + '='.repeat(50));
    console.log('📊 Migration Summary:');
    console.log('='.repeat(50));
    console.log(`Tasks: ${taskCount}`);
    console.log(`Events: ${eventCount}`);
    console.log(`Transactions: ${txnCount}`);
    console.log(`Chat Messages: ${messageCount}`);
    console.log('='.repeat(50));

    await validateMigration();

    console.log('\n✅ Migration complete!');
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

main();
```

### Step 2.4: Configure Environment Variables

1. **Update .env.local**

```bash
# Add Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Database connection string (for Prisma)
DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
```

2. **Verify Environment Variables**
```bash
# Check variables are set
grep SUPABASE .env.local
grep DATABASE_URL .env.local
```

### Step 2.5: Run Migration

1. **Execute Migration Script**
```bash
cd /home/z/my-project
npx tsx migrations/migrate-to-supabase.ts
```

2. **Monitor Output**
   - Watch for any errors
   - Check success/failure counts
   - Verify all tables were migrated

### Step 2.6: Validate Data in Supabase

1. **Check Record Counts in Supabase**

Run in Supabase SQL Editor:

```sql
-- Count records in each table
SELECT 'tasks' as table_name, COUNT(*) as count FROM tasks
UNION ALL
SELECT 'events', COUNT(*) FROM events
UNION ALL
SELECT 'transactions', COUNT(*) FROM transactions
UNION ALL
SELECT 'chat_messages', COUNT(*) FROM chat_messages;
```

2. **Sample Data Verification**

```sql
-- Check task data
SELECT id, title, status, priority, created_at FROM tasks LIMIT 5;

-- Check event data
SELECT id, title, date, type, created_at FROM events LIMIT 5;

-- Check transaction data
SELECT id, title, amount, type, category, created_at FROM transactions LIMIT 5;

-- Check chat message data
SELECT id, role, left(content, 50) as preview, timestamp FROM chat_messages LIMIT 5;
```

3. **Compare with SQLite**

```bash
# SQLite counts
sqlite3 db/custom.db "SELECT 'tasks', COUNT(*) FROM Task;"
sqlite3 db/custom.db "SELECT 'events', COUNT(*) FROM Event;"
sqlite3 db/custom.db "SELECT 'transactions', COUNT(*) FROM Transaction;"
sqlite3 db/custom.db "SELECT 'chat_messages', COUNT(*) FROM ChatMessage;"
```

### Step 2.7: Update Prisma Schema

1. **Replace prisma/schema.prisma**

```prisma
// Nexus OS - AI-Powered Productivity Command Center

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(uuid())
  telegramId    BigInt?  @unique @map("telegram_id")
  username      String?
  firstName     String?  @map("first_name")
  lastName      String?  @map("last_name")
  languageCode  String?  @map("language_code")
  isActive      Boolean  @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  tasks         Task[]
  events        Event[]
  transactions  Transaction[]
  chatMessages  ChatMessage[]

  @@map("users")
}

model Task {
  id          String   @id @default(uuid())
  userId      String?  @map("user_id")
  user        User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String
  description String?
  priority    String   @default("medium") // high, medium, low
  status      String   @default("pending") // pending, in-progress, completed
  dueDate     DateTime? @map("due_date")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([userId])
  @@index([status])
  @@index([dueDate])
  @@map("tasks")
}

model Event {
  id          String   @id @default(uuid())
  userId      String?  @map("user_id")
  user        User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String
  description String?
  date        DateTime
  time        String   @default("09:00")
  duration    String   @default("1h")
  type        String   @default("meeting") // meeting, reminder, deadline
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([userId])
  @@index([date])
  @@map("events")
}

model Transaction {
  id          String   @id @default(uuid())
  userId      String?  @map("user_id")
  user        User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  title       String
  amount      Float
  category    String
  type        String   // income, expense
  date        DateTime
  description String?
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([userId])
  @@index([date])
  @@map("transactions")
}

model ChatMessage {
  id        String   @id @default(uuid())
  userId    String?  @map("user_id")
  user      User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  role      String   // user, assistant, system
  content   String   @db.Text
  source    String   @default("web") // web, telegram
  timestamp DateTime @default(now()) @map("timestamp")

  @@index([userId])
  @@index([timestamp])
  @@map("chat_messages")
}
```

2. **Generate Prisma Client**
```bash
cd /home/z/my-project
npx prisma generate
```

3. **Verify Prisma Connection**
```bash
npx prisma db pull
npx prisma studio
```

---

## ✅ Validation Checklist

### Required Validation

- [ ] **SQLite backup created**
  - [ ] Backup file exists in `migrations/backups/`
  - [ ] Backup can be opened and queried

- [ ] **Data exported from SQLite**
  - [ ] All 4 JSON files created
  - [ ] JSON files are valid
  - [ ] Record counts match SQLite

- [ ] **Data imported to Supabase**
  - [ ] All records imported successfully
  - [ ] No critical errors in migration log

- [ ] **Data integrity verified**
  - [ ] Record counts match between SQLite and Supabase
  - [ ] Sample data verified in Supabase
  - [ ] No data corruption detected

- [ ] **Prisma schema updated**
  - [ ] Schema points to PostgreSQL
  - [ ] All models defined correctly
  - [ ] Prisma client generated successfully

- [ ] **Environment variables configured**
  - [ ] SUPABASE_URL set
  - [ ] SUPABASE_ANON_KEY set
  - [ ] SUPABASE_SERVICE_ROLE_KEY set
  - [ ] DATABASE_URL points to PostgreSQL

---

## 🔧 Troubleshooting

### Issue 1: "Connection refused" error
**Solution**: Verify DATABASE_URL is correct and Supabase project is running.

### Issue 2: "Invalid UUID" error
**Solution**: Check that IDs in SQLite are valid UUIDs. If not, regenerate them during migration.

### Issue 3: Date format errors
**Solution**: Ensure dates are properly converted to ISO 8601 format during migration.

### Issue 4: "Permission denied" errors
**Solution**: Use service role key for migration operations, not anon key.

### Issue 5: Character encoding issues
**Solution**: Ensure JSON files are UTF-8 encoded and special characters are properly escaped.

---

## 📋 Deliverables

After completing this step, you should have:

1. **Backup**
   - SQLite database backup in `migrations/backups/`

2. **Export Files**
   - JSON exports in `migrations/exports/`

3. **Migrated Data**
   - All data in Supabase
   - Data integrity verified

4. **Updated Configuration**
   - Prisma schema updated for PostgreSQL
   - Environment variables configured

5. **Migration Log**
   - Success/failure counts
   - Any issues encountered

---

## 🚀 Next Step

Proceed to **Step 03: Hugging Face Space - Backend Setup**

[step-03-huggingface-setup.md](./step-03-huggingface-setup.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
