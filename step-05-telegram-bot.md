# Step 05: Telegram Bot Integration

## 📋 Overview

Implement a Telegram bot that allows users to interact with Nexus OS through natural language commands, providing mobile accessibility and real-time notifications.

## 🎯 Objectives

- ✅ Create Telegram bot via BotFather
- ✅ Implement bot handlers and commands
- ✅ Integrate bot with LangChain tools
- ✅ Add user authentication
- ✅ Test all bot commands
- ✅ Configure webhook (optional)

## ⏱️ Estimated Time: 2-3 hours

---

## 📝 Implementation Steps

### Step 5.1: Create Telegram Bot

1. **Open Telegram and Find BotFather**
   - Search for `@BotFather` in Telegram
   - Start a conversation

2. **Create New Bot**
   - Send `/newbot`
   - Follow the prompts:
     - Bot name: `Nexus OS Assistant` (or your preferred name)
     - Username: `nexus_os_bot` (must end in `_bot` and be unique)
   - Copy the **API token** (starts with `123456789:ABC...`)
   - **Save this token securely!**

3. **Optional: Configure Bot Settings**
   - `/setdescription` - Set a description
   - `/setabouttext` - Set the "About" text
   - `/setuserpic` - Set a profile picture
   - `/setcommands` - Set command list (we'll do this later)

### Step 5.2: Add Telegram Token to Environment

1. **Update Hugging Face Space Variables**
   - Go to your Hugging Face Space settings
   - Add new variable:
     ```
     TELEGRAM_BOT_TOKEN = your-telegram-bot-token-here
     ```
   - Mark as Secret

### Step 5.3: Implement Telegram Bot

Create `hf-space/telegram/bot.py`:

```python
import asyncio
import threading
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import (
    Application,
    CommandHandler,
    MessageHandler,
    CallbackQueryHandler,
    ContextTypes,
    filters,
)
from typing import Optional
from database.supabase_client import SupabaseClient


class TelegramBot:
    """Telegram bot for Nexus OS."""

    def __init__(self, token: str, supabase: SupabaseClient):
        self.token = token
        self.supabase = supabase
        self.application = Application.builder().token(token).build()
        self._setup_handlers()

    def _setup_handlers(self):
        """Register all command and message handlers."""
        # Command handlers
        self.application.add_handler(CommandHandler("start", self.start_command))
        self.application.add_handler(CommandHandler("help", self.help_command))
        self.application.add_handler(CommandHandler("tasks", self.tasks_command))
        self.application.add_handler(CommandHandler("calendar", self.calendar_command))
        self.application.add_handler(CommandHandler("finance", self.finance_command))
        self.application.add_handler(CommandHandler("balance", self.balance_command))
        self.application.add_handler(CommandHandler("today", self.today_command))

        # Callback query handler (for inline buttons)
        self.application.add_handler(CallbackQueryHandler(self.button_callback))

        # Message handler (for all text messages)
        self.application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, self.handle_message))

    async def start_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /start command - Register user and show welcome message."""
        user = update.effective_user

        # Get or create user in database
        db_user = self.supabase.get_user_by_telegram_id(user.id)
        if not db_user:
            db_user = self.supabase.create_user(
                telegram_id=user.id,
                username=user.username,
                first_name=user.first_name,
                last_name=user.last_name
            )

        welcome_message = f"""🤖 *Welcome to Nexus OS, {user.first_name}!*

I'm your AI-powered productivity assistant. I can help you with:

📋 **Task Management**
• Create, view, update, and delete tasks
• Set priorities and due dates

📅 **Calendar Scheduling**
• Schedule meetings, reminders, and deadlines
• View today's and upcoming events

💰 **Financial Tracking**
• Record income and expenses
• Track categories and view summaries

💬 **Natural Language Commands**
Just type what you want to do! For example:
• "Create a task to finish the report"
• "What's on my calendar today?"
• "Add an expense of $50 for lunch"

Use /help to see all available commands."""

        # Create main menu keyboard
        keyboard = [
            [InlineKeyboardButton("📋 Tasks", callback_data="menu_tasks")],
            [InlineKeyboardButton("📅 Calendar", callback_data="menu_calendar")],
            [InlineKeyboardButton("💰 Finance", callback_data="menu_finance")],
            [InlineKeyboardButton("💬 Chat Mode", callback_data="menu_chat")],
        ]
        reply_markup = InlineKeyboardMarkup(keyboard)

        await update.message.reply_text(
            welcome_message,
            parse_mode='Markdown',
            reply_markup=reply_markup
        )

    async def help_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /help command - Show available commands."""
        help_text = """📚 *Nexus OS Commands*

*General Commands:*
/start - Start the bot and see the main menu
/help - Show this help message

*Task Commands:*
/tasks - View all your tasks

*Calendar Commands:*
/calendar - View your calendar
/today - See today's events

*Finance Commands:*
/finance - View all transactions
/balance - Check your balance

*Natural Language:*
You can also just type what you want!
• "Create a high priority task"
• "What's my balance?"
• "Show me today's events""""

        await update.message.reply_text(help_text, parse_mode='Markdown')

    async def tasks_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /tasks command - Show all tasks."""
        tasks = self.supabase.get_tasks()

        if not tasks:
            await update.message.reply_text("📋 You have no tasks yet. Type 'create a task' to add one!")
            return

        # Group by status
        pending = [t for t in tasks if t['status'] == 'pending']
        in_progress = [t for t in tasks if t['status'] == 'in-progress']
        completed = [t for t in tasks if t['status'] == 'completed']

        response = f"📋 *Your Tasks ({len(tasks)})*\n\n"

        if pending:
            response += "*⏳ Pending:*\n"
            for task in pending[:5]:
                priority_emoji = "🔴" if task['priority'] == 'high' else "🟡" if task['priority'] == 'medium' else "🟢"
                response += f"{priority_emoji} {task['title']}\n"
            response += "\n"

        if in_progress:
            response += "*🔄 In Progress:*\n"
            for task in in_progress[:5]:
                response += f"• {task['title']}\n"
            response += "\n"

        if completed:
            response += f"*✅ Completed: {len(completed)}*\n"

        await update.message.reply_text(response, parse_mode='Markdown')

    async def calendar_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /calendar command - Show upcoming events."""
        from datetime import datetime, timedelta

        today = datetime.now()
        next_week = today + timedelta(days=7)

        events = self.supabase.get_events()
        upcoming = [e for e in events if e['date'] >= today.strftime('%Y-%m-%d') and e['date'] <= next_week.strftime('%Y-%m-%d')]

        if not upcoming:
            await update.message.reply_text("📅 You have no upcoming events this week!")
            return

        response = f"📅 *Upcoming Events ({len(upcoming)})*\n\n"

        for event in upcoming[:10]:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{type_emoji} *{event['title']}*\n"
            response += f"   📆 {event['date']} at {event['time']}\n\n"

        await update.message.reply_text(response, parse_mode='Markdown')

    async def today_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /today command - Show today's events."""
        from datetime import datetime

        today = datetime.now().strftime('%Y-%m-%d')
        events = self.supabase.get_events({'date': today})

        if not events:
            await update.message.reply_text("📅 You have no events scheduled for today!")
            return

        response = f"📅 *Today's Schedule ({len(events)} events)*\n\n"

        for event in events:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{event['time']} {type_emoji} {event['title']}\n"

        await update.message.reply_text(response, parse_mode='Markdown')

    async def finance_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /finance command - Show recent transactions."""
        transactions = self.supabase.get_transactions()

        if not transactions:
            await update.message.reply_text("💳 No transactions recorded yet!")
            return

        response = f"💳 *Recent Transactions ({len(transactions)})*\n\n"

        for t in transactions[:10]:
            emoji = "💰" if t['type'] == 'income' else "💸"
            sign = "+" if t['type'] == 'income' else "-"
            response += f"{emoji} {t['title']}: {sign}${t['amount']:.2f}\n"
            response += f"   📁 {t['category']} | 📅 {t['date']}\n\n"

        await update.message.reply_text(response, parse_mode='Markdown')

    async def balance_command(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle /balance command - Show financial summary."""
        transactions = self.supabase.get_transactions()

        income = sum(t['amount'] for t in transactions if t['type'] == 'income')
        expenses = sum(abs(t['amount']) for t in transactions if t['type'] == 'expense')
        balance = income - expenses

        balance_emoji = "✅" if balance >= 0 else "❌"

        response = f"""💰 *Financial Summary*

💵 Income: ${income:.2f}
💸 Expenses: ${expenses:.2f}
{balance_emoji} Balance: ${balance:.2f}

📊 Total Transactions: {len(transactions)}"""

        await update.message.reply_text(response, parse_mode='Markdown')

    async def button_callback(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle inline button callbacks."""
        query = update.callback_query
        await query.answer()

        action = query.data

        if action == "menu_tasks":
            await self.tasks_command(update, context)
        elif action == "menu_calendar":
            await self.calendar_command(update, context)
        elif action == "menu_finance":
            await self.finance_command(update, context)
        elif action == "menu_chat":
            await query.message.reply_text(
                "💬 *Chat Mode*\n\nI'm ready to help! Just type what you want to do.\n\nExamples:\n• Create a task\n• Add an expense\n• What's on my calendar?",
                parse_mode='Markdown'
            )

    async def handle_message(self, update: Update, context: ContextTypes.DEFAULT_TYPE):
        """Handle text messages - Process through LangChain tools."""
        # Import here to avoid circular dependency
        import sys
        import os
        sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
        from tools.task_tool import TaskTool
        from tools.finance_tool import FinanceTool
        from tools.calendar_tool import CalendarTool
        from tools.query_tool import QueryTool

        user_message = update.message.text
        user_id = str(update.effective_user.id)

        # Send typing indicator
        await update.message.chat.send_action('typing')

        # Initialize tools
        task_tool = TaskTool(self.supabase)
        finance_tool = FinanceTool(self.supabase)
        calendar_tool = CalendarTool(self.supabase)
        query_tool = QueryTool(self.supabase)

        # Simple routing based on keywords
        message_lower = user_message.lower()
        response = ""

        try:
            if any(word in message_lower for word in ['task', 'todo']):
                response = await task_tool.execute(user_message)
            elif any(word in message_lower for word in ['expense', 'income', 'money', 'transaction', 'spend', 'balance']):
                response = await finance_tool.execute(user_message)
            elif any(word in message_lower for word in ['event', 'meeting', 'calendar', 'schedule', 'reminder']):
                response = await calendar_tool.execute(user_message)
            elif any(word in message_lower for word in ['search', 'find', 'what', 'show']):
                response = await query_tool.execute(user_message)
            else:
                response = await query_tool.execute(user_message)

            # Send response
            await update.message.reply_text(response, parse_mode='Markdown')

        except Exception as e:
            error_message = f"❌ Sorry, I encountered an error: {str(e)}"
            await update.message.reply_text(error_message)

    def run(self):
        """Start the bot."""
        print("🤖 Telegram Bot started!")
        self.application.run_polling(allowed_updates=Update.ALL_TYPES)


def setup_telegram_bot(token: str, supabase: SupabaseClient):
    """Setup and start the Telegram bot in a separate thread."""
    bot = TelegramBot(token, supabase)

    # Run bot in a separate thread
    bot_thread = threading.Thread(target=bot.run, daemon=True)
    bot_thread.start()

    print("✅ Telegram bot initialized and running in background thread")
    return bot
```

Create `hf-space/telegram/__init__.py`:

```python
from .bot import TelegramBot, setup_telegram_bot

__all__ = ['TelegramBot', 'setup_telegram_bot']
```

### Step 5.4: Integrate Bot with Main Application

Update `hf-space/app.py` to start the Telegram bot:

```python
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from config.settings import Settings
from database.supabase_client import SupabaseClient
from tools.task_tool import TaskTool
from tools.finance_tool import FinanceTool
from tools.calendar_tool import CalendarTool
from tools.query_tool import QueryTool

# Initialize FastAPI app
app = FastAPI(
    title="Nexus OS Backend",
    version="1.0.0",
    description="AI-powered productivity backend with LangChain + Ollama + Telegram"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize settings
settings = Settings()

# Initialize Supabase client
supabase = SupabaseClient(settings.supabase_url, settings.supabase_key)

# Initialize tools
task_tool = TaskTool(supabase)
finance_tool = FinanceTool(supabase)
calendar_tool = CalendarTool(supabase)
query_tool = QueryTool(supabase)

# Setup Telegram bot if token is provided
if settings.telegram_bot_token:
    from telegram.bot import setup_telegram_bot
    telegram_bot = setup_telegram_bot(settings.telegram_bot_token, supabase)
else:
    telegram_bot = None
    print("⚠️  Telegram bot token not provided. Bot will not start.")

# Tool registry
TOOL_REGISTRY = {
    'task': task_tool,
    'finance': finance_tool,
    'calendar': calendar_tool,
    'query': query_tool
}


@app.get("/")
async def root():
    return {
        "status": "online",
        "service": "Nexus OS Backend",
        "version": "1.0.0",
        "tools": list(TOOL_REGISTRY.keys()),
        "telegram_bot": "running" if telegram_bot else "not configured"
    }


@app.get("/health")
async def health_check():
    try:
        supabase.check_connection()
        return {
            "status": "healthy",
            "database": "connected",
            "tools": len(TOOL_REGISTRY),
            "telegram_bot": "running" if telegram_bot else "not configured"
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))


# ... (rest of the app.py remains the same as Step 4)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7860)
```

### Step 5.5: Deploy and Test

1. **Upload Updated Files to Hugging Face**
   - Push updated `app.py`
   - Push `telegram/` directory

2. **Wait for Rebuild**
   - Monitor build logs
   - Wait for deployment

3. **Test Bot Commands**

Open Telegram and test:

```
/start
```
Expected: Welcome message with inline buttons

```
/help
```
Expected: Help text with all commands

```
/tasks
```
Expected: List of tasks

```
/today
```
Expected: Today's events

```
/balance
```
Expected: Financial summary

4. **Test Natural Language**

```
Create a task to buy groceries
```

```
What's my balance?
```

```
Show me today's events
```

```
Add an expense of $25 for lunch
```

### Step 5.6: Configure Bot Commands (Optional)

To make the commands appear in Telegram's command menu:

1. **Open Telegram and message @BotFather**
2. **Send `/setcommands`**
3. **Select your bot**
4. **Paste this command list:**

```
start - Start the bot and see the main menu
help - Show available commands
tasks - View all your tasks
calendar - View upcoming events
today - See today's events
finance - View recent transactions
balance - Check your financial summary
```

5. **Send the message**

Now when users type `/` in your bot, they'll see these commands!

---

## ✅ Validation Checklist

### Required Validation

- [ ] **Bot created successfully**
  - [ ] Bot token obtained
  - [ ] Bot can be found in Telegram

- [ ] **Bot integrated with backend**
  - [ ] Bot starts with backend
  - [ ] Bot logs show "Telegram Bot started!"

- [ ] **Commands working**
  - [ ] /start shows welcome message
  - [ ] /help shows command list
  - [ ] /tasks shows tasks
  - [ ] /calendar shows events
  - [ ] /today shows today's events
  - [ ] /finance shows transactions
  - [ ] /balance shows summary

- [ ] **Inline buttons working**
  - [ ] Tasks button works
  - [ ] Calendar button works
  - [ ] Finance button works
  - [ ] Chat Mode button works

- [ ] **Natural language working**
  - [ ] Can create tasks
  - [ ] Can add expenses
  - [ ] Can query calendar
  - [ ] Can search data

- [ ] **User authentication**
  - [ ] Users are created in database
  - [ ] Telegram ID is stored

---

## 🔧 Troubleshooting

### Issue 1: Bot doesn't respond
**Solution**: Check Hugging Face logs, verify token is correct and marked as Secret.

### Issue 2: "Unauthorized" error
**Solution**: Regenerate bot token via BotFather and update environment variable.

### Issue 3: Bot starts but commands don't work
**Solution**: Check that handlers are registered properly in `_setup_handlers()`.

### Issue 4: Database operations failing
**Solution**: Verify Supabase connection and user has permissions.

### Issue 5: Bot crashes on message
**Solution**: Check error logs, ensure all tools are properly imported.

---

## 📋 Deliverables

After completing this step, you should have:

1. **Telegram Bot**
   - Bot created via BotFather
   - Bot integrated with backend
   - All commands working

2. **Natural Language Interface**
   - Can create/read/update/delete via chat
   - Understands natural language commands

3. **User Management**
   - Users authenticated via Telegram ID
   - User data stored in database

4. **Test Results**
   - All commands tested
   - Natural language queries verified

---

## 🚀 Next Step

Proceed to **Step 06: Next.js API Routes - Proxy Layer**

[step-06-nextjs-api-routes.md](./step-06-nextjs-api-routes.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
