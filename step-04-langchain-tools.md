# Step 04: LangChain Tools Implementation

## 📋 Overview

Implement LangChain tools (TaskTool, FinanceTool, CalendarTool, QueryTool) that enable AI to interact with the Supabase database through natural language commands.

## 🎯 Objectives

- ✅ Implement TaskTool with CRUD operations
- ✅ Implement FinanceTool with CRUD operations
- ✅ Implement CalendarTool with CRUD operations
- ✅ Implement QueryTool for cross-domain search
- ✅ Integrate tools with LangChain agent
- ✅ Test natural language commands

## ⏱️ Estimated Time: 4-5 hours

---

## 📝 Implementation Steps

### Step 4.1: Create Tool Base Classes

Create `hf-space/tools/__init__.py`:

```python
from .task_tool import TaskTool
from .finance_tool import FinanceTool
from .calendar_tool import CalendarTool
from .query_tool import QueryTool

__all__ = ['TaskTool', 'FinanceTool', 'CalendarTool', 'QueryTool']
```

### Step 4.2: Implement TaskTool

Create `hf-space/tools/task_tool.py`:

```python
from typing import Dict, Any, Optional, List
from database.supabase_client import SupabaseClient
import json


class TaskTool:
    """LangChain tool for task management operations."""

    def __init__(self, supabase: SupabaseClient):
        self.supabase = supabase
        self.name = "task_tool"
        self.description = """
        Manage tasks in the Nexus OS system.

        Available operations:
        - CREATE: Create a new task (requires title, optional description, priority, dueDate)
        - READ: Get all tasks or filter by status/priority
        - UPDATE: Update task properties (requires id)
        - DELETE: Remove a task (requires id, asks for confirmation)
        - SEARCH: Search tasks by title or description

        Usage examples:
        - "Create a task to finish the project report by Friday"
        - "Show me all high priority tasks"
        - "Update task abc123 to status completed"
        - "Delete task abc123"
        - "Search for tasks containing 'report'"
        """

    async def execute(self, input_str: str) -> str:
        """Execute task operations based on natural language input."""
        operation, params = self._parse_input(input_str)

        try:
            if operation == "CREATE":
                return await self._create_task(params)
            elif operation == "READ":
                return await self._read_tasks(params)
            elif operation == "UPDATE":
                return await self._update_task(params)
            elif operation == "DELETE":
                return await self._delete_task(params)
            elif operation == "SEARCH":
                return await self._search_tasks(params)
            else:
                return "I couldn't understand the task operation. Please specify create, read, update, delete, or search."
        except Exception as e:
            return f"Error executing task operation: {str(e)}"

    def execute_direct(self, operation: str, data: Dict[str, Any]) -> Any:
        """Direct execution for API endpoints (bypasses AI parsing)."""
        if operation == "create":
            return self.supabase.create_task(data)
        elif operation == "read":
            return self.supabase.get_tasks(data.get('filters'))
        elif operation == "update":
            task_id = data.pop('id')
            return self.supabase.update_task(task_id, data)
        elif operation == "delete":
            return self.supabase.delete_task(data['id'])
        elif operation == "search":
            return self._search_direct(data.get('query', ''))
        else:
            raise ValueError(f"Unknown operation: {operation}")

    def _parse_input(self, input_str: str) -> tuple:
        """Parse natural language input to extract operation and parameters."""
        input_lower = input_str.lower()

        if any(word in input_lower for word in ['create', 'add', 'new task', 'make a']):
            operation = "CREATE"
            params = self._extract_create_params(input_str)
        elif any(word in input_lower for word in ['update', 'change', 'modify', 'set']):
            operation = "UPDATE"
            params = self._extract_update_params(input_str)
        elif any(word in input_lower for word in ['delete', 'remove', 'erase']):
            operation = "DELETE"
            params = self._extract_delete_params(input_str)
        elif any(word in input_lower for word in ['search', 'find', 'look for']):
            operation = "SEARCH"
            params = {'query': input_str}
        else:
            operation = "READ"
            params = self._extract_read_params(input_str)

        return operation, params

    def _extract_create_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for task creation."""
        params = {'title': input_str, 'priority': 'medium', 'status': 'pending'}

        if 'high' in input_str.lower():
            params['priority'] = 'high'
        elif 'low' in input_str.lower():
            params['priority'] = 'low'

        return params

    def _extract_read_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for task reading."""
        params = {}
        input_lower = input_str.lower()

        if 'high' in input_lower:
            params['priority'] = 'high'
        elif 'low' in input_lower:
            params['priority'] = 'low'

        if 'pending' in input_lower:
            params['status'] = 'pending'
        elif 'completed' in input_lower or 'done' in input_lower:
            params['status'] = 'completed'
        elif 'in progress' in input_lower:
            params['status'] = 'in-progress'

        return params

    def _extract_update_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for task update."""
        params = {}

        if 'complete' in input_str.lower() or 'done' in input_str.lower():
            params['status'] = 'completed'
        elif 'in progress' in input_str.lower():
            params['status'] = 'in-progress'

        return params

    def _extract_delete_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for task deletion."""
        return {'confirmation_required': True}

    async def _create_task(self, params: Dict[str, Any]) -> str:
        """Create a new task."""
        task = self.supabase.create_task(params)
        return f"✅ Task created successfully!\n\nTitle: {task['title']}\nPriority: {task['priority']}\nStatus: {task['status']}"

    async def _read_tasks(self, params: Dict[str, Any]) -> str:
        """Read tasks with optional filters."""
        tasks = self.supabase.get_tasks(params)

        if not tasks:
            return "No tasks found."

        response = f"📋 Found {len(tasks)} task(s):\n\n"
        for task in tasks[:10]:
            status_emoji = "✅" if task['status'] == 'completed' else "⏳"
            priority_emoji = "🔴" if task['priority'] == 'high' else "🟡" if task['priority'] == 'medium' else "🟢"
            response += f"{status_emoji} {priority_emoji} {task['title']}\n"

        if len(tasks) > 10:
            response += f"\n... and {len(tasks) - 10} more"

        return response

    async def _update_task(self, params: Dict[str, Any]) -> str:
        """Update a task."""
        if 'id' not in params:
            return "❌ Please provide the task ID to update."

        task = self.supabase.update_task(params['id'], params)
        return f"✅ Task updated successfully!\n\nTitle: {task['title']}"

    async def _delete_task(self, params: Dict[str, Any]) -> str:
        """Delete a task with confirmation."""
        if 'id' not in params:
            return "❌ Please provide the task ID to delete."

        if params.get('confirmed'):
            self.supabase.delete_task(params['id'])
            return "✅ Task deleted successfully."
        else:
            return f"⚠️ Are you sure you want to delete task {params['id']}? Reply with 'yes' to confirm."

    async def _search_tasks(self, params: Dict[str, Any]) -> str:
        """Search tasks by query."""
        query = params.get('query', '')
        tasks = self._search_direct(query)

        if not tasks:
            return f"No tasks found matching '{query}'."

        response = f"🔍 Search results for '{query}':\n\n"
        for task in tasks:
            response += f"• {task['title']}\n"

        return response

    def _search_direct(self, query: str) -> List[Dict[str, Any]]:
        """Direct search implementation."""
        all_tasks = self.supabase.get_tasks()
        query_lower = query.lower()

        results = []
        for task in all_tasks:
            if query_lower in task['title'].lower() or (task.get('description') and query_lower in task['description'].lower()):
                results.append(task)

        return results
```

### Step 4.3: Implement FinanceTool

Create `hf-space/tools/finance_tool.py`:

```python
from typing import Dict, Any, Optional, List
from database.supabase_client import SupabaseClient


class FinanceTool:
    """LangChain tool for financial transaction management."""

    def __init__(self, supabase: SupabaseClient):
        self.supabase = supabase
        self.name = "finance_tool"
        self.description = """
        Manage financial transactions in the Nexus OS system.

        Available operations:
        - CREATE: Create a new income or expense transaction
        - READ: Get all transactions or filter by type/category
        - UPDATE: Update transaction details (requires id)
        - DELETE: Remove a transaction (requires id, asks for confirmation)
        - SEARCH: Search transactions by description
        - SUMMARY: Get financial summary (income, expenses, balance)

        Usage examples:
        - "Add an expense of $50 for groceries"
        - "Record income of $2000 from salary"
        - "Show me all expenses for this month"
        - "What's my current balance?"
        - "Delete transaction abc123"
        """

    async def execute(self, input_str: str) -> str:
        """Execute finance operations based on natural language input."""
        operation, params = self._parse_input(input_str)

        try:
            if operation == "CREATE":
                return await self._create_transaction(params)
            elif operation == "READ":
                return await self._read_transactions(params)
            elif operation == "UPDATE":
                return await self._update_transaction(params)
            elif operation == "DELETE":
                return await self._delete_transaction(params)
            elif operation == "SEARCH":
                return await self._search_transactions(params)
            elif operation == "SUMMARY":
                return await self._get_summary(params)
            else:
                return "I couldn't understand the finance operation. Please specify create, read, update, delete, search, or summary."
        except Exception as e:
            return f"Error executing finance operation: {str(e)}"

    def execute_direct(self, operation: str, data: Dict[str, Any]) -> Any:
        """Direct execution for API endpoints."""
        if operation == "create":
            return self.supabase.create_transaction(data)
        elif operation == "read":
            return self.supabase.get_transactions(data.get('filters'))
        elif operation == "update":
            transaction_id = data.pop('id')
            return self.supabase.update_transaction(transaction_id, data)
        elif operation == "delete":
            return self.supabase.delete_transaction(data['id'])
        elif operation == "summary":
            return self._get_summary_direct()
        else:
            raise ValueError(f"Unknown operation: {operation}")

    def _parse_input(self, input_str: str) -> tuple:
        """Parse natural language input to extract operation and parameters."""
        input_lower = input_str.lower()

        if any(word in input_lower for word in ['add', 'create', 'record', 'new transaction', 'expense', 'income']):
            operation = "CREATE"
            params = self._extract_create_params(input_str)
        elif any(word in input_lower for word in ['update', 'change', 'modify']):
            operation = "UPDATE"
            params = self._extract_update_params(input_str)
        elif any(word in input_lower for word in ['delete', 'remove']):
            operation = "DELETE"
            params = self._extract_delete_params(input_str)
        elif any(word in input_lower for word in ['search', 'find']):
            operation = "SEARCH"
            params = {'query': input_str}
        elif any(word in input_lower for word in ['balance', 'summary', 'total', 'how much']):
            operation = "SUMMARY"
            params = {}
        else:
            operation = "READ"
            params = self._extract_read_params(input_str)

        return operation, params

    def _extract_create_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for transaction creation."""
        params = {
            'title': input_str,
            'amount': 0,
            'category': 'general',
            'type': 'expense'
        }

        if 'income' in input_str.lower():
            params['type'] = 'income'
        elif 'expense' in input_str.lower():
            params['type'] = 'expense'

        categories = ['food', 'groceries', 'transport', 'salary', 'rent', 'utilities', 'entertainment', 'shopping']
        for category in categories:
            if category in input_str.lower():
                params['category'] = category
                break

        return params

    def _extract_read_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for transaction reading."""
        params = {}
        input_lower = input_str.lower()

        if 'income' in input_lower:
            params['type'] = 'income'
        elif 'expense' in input_lower:
            params['type'] = 'expense'

        return params

    def _extract_update_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for transaction update."""
        return {}

    def _extract_delete_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for transaction deletion."""
        return {'confirmation_required': True}

    async def _create_transaction(self, params: Dict[str, Any]) -> str:
        """Create a new transaction."""
        transaction = self.supabase.create_transaction(params)
        type_emoji = "💰" if transaction['type'] == 'income' else "💸"
        return f"{type_emoji} {transaction['type'].title()} recorded successfully!\n\nTitle: {transaction['title']}\nAmount: ${transaction['amount']}\nCategory: {transaction['category']}"

    async def _read_transactions(self, params: Dict[str, Any]) -> str:
        """Read transactions with optional filters."""
        transactions = self.supabase.get_transactions(params)

        if not transactions:
            return "No transactions found."

        response = f"💳 Found {len(transactions)} transaction(s):\n\n"
        for t in transactions[:10]:
            emoji = "💰" if t['type'] == 'income' else "💸"
            sign = "+" if t['type'] == 'income' else "-"
            response += f"{emoji} {t['title']}: {sign}${t['amount']} ({t['category']})\n"

        return response

    async def _update_transaction(self, params: Dict[str, Any]) -> str:
        """Update a transaction."""
        if 'id' not in params:
            return "❌ Please provide the transaction ID to update."

        self.supabase.update_transaction(params['id'], params)
        return "✅ Transaction updated successfully!"

    async def _delete_transaction(self, params: Dict[str, Any]) -> str:
        """Delete a transaction with confirmation."""
        if 'id' not in params:
            return "❌ Please provide the transaction ID to delete."

        if params.get('confirmed'):
            self.supabase.delete_transaction(params['id'])
            return "✅ Transaction deleted successfully."
        else:
            return f"⚠️ Are you sure you want to delete transaction {params['id']}? Reply with 'yes' to confirm."

    async def _search_transactions(self, params: Dict[str, Any]) -> str:
        """Search transactions by query."""
        query = params.get('query', '')
        transactions = self._search_direct(query)

        if not transactions:
            return f"No transactions found matching '{query}'."

        response = f"🔍 Search results for '{query}':\n\n"
        for t in transactions:
            emoji = "💰" if t['type'] == 'income' else "💸"
            response += f"{emoji} {t['title']}: ${t['amount']}\n"

        return response

    async def _get_summary(self, params: Dict[str, Any]) -> str:
        """Get financial summary."""
        summary = self._get_summary_direct()

        balance_emoji = "✅" if summary['balance'] >= 0 else "❌"

        return f"""💰 Financial Summary

💵 Total Income: ${summary['income']:.2f}
💸 Total Expenses: ${summary['expenses']:.2f}
{balance_emoji} Balance: ${summary['balance']:.2f}

📊 Total Transactions: {summary['count']}"""

    def _get_summary_direct(self) -> Dict[str, Any]:
        """Direct summary implementation."""
        transactions = self.supabase.get_transactions()

        income = sum(t['amount'] for t in transactions if t['type'] == 'income')
        expenses = sum(abs(t['amount']) for t in transactions if t['type'] == 'expense')
        balance = income - expenses

        return {
            'income': income,
            'expenses': expenses,
            'balance': balance,
            'count': len(transactions)
        }

    def _search_direct(self, query: str) -> List[Dict[str, Any]]:
        """Direct search implementation."""
        all_transactions = self.supabase.get_transactions()
        query_lower = query.lower()

        return [t for t in all_transactions if query_lower in t['title'].lower()]
```

### Step 4.4: Implement CalendarTool

Create `hf-space/tools/calendar_tool.py`:

```python
from typing import Dict, Any, Optional, List
from database.supabase_client import SupabaseClient
from datetime import datetime, timedelta


class CalendarTool:
    """LangChain tool for calendar event management."""

    def __init__(self, supabase: SupabaseClient):
        self.supabase = supabase
        self.name = "calendar_tool"
        self.description = """
        Manage calendar events in the Nexus OS system.

        Available operations:
        - CREATE: Create a new event (requires title, date, optional time/duration/type)
        - READ: Get all events or filter by date/type
        - UPDATE: Update event details (requires id)
        - DELETE: Remove an event (requires id, asks for confirmation)
        - SEARCH: Search events by title or description
        - TODAY: Get today's events
        - UPCOMING: Get upcoming events

        Usage examples:
        - "Schedule a meeting with John tomorrow at 2pm"
        - "Create a reminder for the project deadline on Friday"
        - "What do I have scheduled for today?"
        - "Show me upcoming events"
        - "Delete event abc123"
        """

    async def execute(self, input_str: str) -> str:
        """Execute calendar operations based on natural language input."""
        operation, params = self._parse_input(input_str)

        try:
            if operation == "CREATE":
                return await self._create_event(params)
            elif operation == "READ":
                return await self._read_events(params)
            elif operation == "UPDATE":
                return await self._update_event(params)
            elif operation == "DELETE":
                return await self._delete_event(params)
            elif operation == "SEARCH":
                return await self._search_events(params)
            elif operation == "TODAY":
                return await self._get_today_events(params)
            elif operation == "UPCOMING":
                return await self._get_upcoming_events(params)
            else:
                return "I couldn't understand the calendar operation. Please specify create, read, update, delete, search, today, or upcoming."
        except Exception as e:
            return f"Error executing calendar operation: {str(e)}"

    def execute_direct(self, operation: str, data: Dict[str, Any]) -> Any:
        """Direct execution for API endpoints."""
        if operation == "create":
            return self.supabase.create_event(data)
        elif operation == "read":
            return self.supabase.get_events(data.get('filters'))
        elif operation == "update":
            event_id = data.pop('id')
            return self.supabase.update_event(event_id, data)
        elif operation == "delete":
            return self.supabase.delete_event(data['id'])
        elif operation == "today":
            return self._get_today_direct()
        elif operation == "upcoming":
            return self._get_upcoming_direct()
        else:
            raise ValueError(f"Unknown operation: {operation}")

    def _parse_input(self, input_str: str) -> tuple:
        """Parse natural language input to extract operation and parameters."""
        input_lower = input_str.lower()

        if any(word in input_lower for word in ['schedule', 'create', 'add', 'new event', 'meeting', 'reminder', 'deadline']):
            operation = "CREATE"
            params = self._extract_create_params(input_str)
        elif any(word in input_lower for word in ['update', 'change', 'modify']):
            operation = "UPDATE"
            params = self._extract_update_params(input_str)
        elif any(word in input_lower for word in ['delete', 'remove', 'cancel']):
            operation = "DELETE"
            params = self._extract_delete_params(input_str)
        elif any(word in input_lower for word in ['search', 'find']):
            operation = "SEARCH"
            params = {'query': input_str}
        elif 'today' in input_lower:
            operation = "TODAY"
            params = {}
        elif 'upcoming' in input_lower or 'next' in input_lower:
            operation = "UPCOMING"
            params = {}
        else:
            operation = "READ"
            params = self._extract_read_params(input_str)

        return operation, params

    def _extract_create_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for event creation."""
        params = {
            'title': input_str,
            'date': datetime.now().strftime('%Y-%m-%d'),
            'time': '09:00',
            'duration': '1h',
            'type': 'meeting'
        }

        if 'meeting' in input_str.lower():
            params['type'] = 'meeting'
        elif 'reminder' in input_str.lower():
            params['type'] = 'reminder'
        elif 'deadline' in input_str.lower():
            params['type'] = 'deadline'

        if 'tomorrow' in input_str.lower():
            tomorrow = datetime.now() + timedelta(days=1)
            params['date'] = tomorrow.strftime('%Y-%m-%d')
        elif 'today' in input_str.lower():
            params['date'] = datetime.now().strftime('%Y-%m-%d')

        return params

    def _extract_read_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for event reading."""
        params = {}
        input_lower = input_str.lower()

        if 'meeting' in input_lower:
            params['type'] = 'meeting'
        elif 'reminder' in input_lower:
            params['type'] = 'reminder'

        return params

    def _extract_update_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for event update."""
        return {}

    def _extract_delete_params(self, input_str: str) -> Dict[str, Any]:
        """Extract parameters for event deletion."""
        return {'confirmation_required': True}

    async def _create_event(self, params: Dict[str, Any]) -> str:
        """Create a new event."""
        event = self.supabase.create_event(params)
        type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"

        return f"""{type_emoji} Event created successfully!

Title: {event['title']}
Date: {event['date']}
Time: {event['time']}
Duration: {event['duration']}
Type: {event['type']}"""

    async def _read_events(self, params: Dict[str, Any]) -> str:
        """Read events with optional filters."""
        events = self.supabase.get_events(params)

        if not events:
            return "No events found."

        response = f"📅 Found {len(events)} event(s):\n\n"
        for event in events[:10]:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{type_emoji} {event['title']}\n   📆 {event['date']} at {event['time']}\n\n"

        return response

    async def _update_event(self, params: Dict[str, Any]) -> str:
        """Update an event."""
        if 'id' not in params:
            return "❌ Please provide the event ID to update."

        self.supabase.update_event(params['id'], params)
        return "✅ Event updated successfully!"

    async def _delete_event(self, params: Dict[str, Any]) -> str:
        """Delete an event with confirmation."""
        if 'id' not in params:
            return "❌ Please provide the event ID to delete."

        if params.get('confirmed'):
            self.supabase.delete_event(params['id'])
            return "✅ Event deleted successfully."
        else:
            return f"⚠️ Are you sure you want to delete event {params['id']}? Reply with 'yes' to confirm."

    async def _search_events(self, params: Dict[str, Any]) -> str:
        """Search events by query."""
        query = params.get('query', '')
        events = self._search_direct(query)

        if not events:
            return f"No events found matching '{query}'."

        response = f"🔍 Search results for '{query}':\n\n"
        for event in events:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{type_emoji} {event['title']} on {event['date']}\n"

        return response

    async def _get_today_events(self, params: Dict[str, Any]) -> str:
        """Get today's events."""
        events = self._get_today_direct()

        if not events:
            return "📅 You have no events scheduled for today."

        response = f"📅 Today's Schedule ({len(events)} event(s)):\n\n"
        for event in events:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{event['time']} {type_emoji} {event['title']}\n"

        return response

    async def _get_upcoming_events(self, params: Dict[str, Any]) -> str:
        """Get upcoming events."""
        events = self._get_upcoming_direct()

        if not events:
            return "📅 You have no upcoming events."

        response = f"📅 Upcoming Events ({len(events)} event(s)):\n\n"
        for event in events[:10]:
            type_emoji = "📅" if event['type'] == 'meeting' else "⏰" if event['type'] == 'reminder' else "🎯"
            response += f"{event['date']} at {event['time']} {type_emoji} {event['title']}\n"

        return response

    def _get_today_direct(self) -> List[Dict[str, Any]]:
        """Get today's events directly."""
        today = datetime.now().strftime('%Y-%m-%d')
        return self.supabase.get_events({'date': today})

    def _get_upcoming_direct(self) -> List[Dict[str, Any]]:
        """Get upcoming events directly."""
        today = datetime.now().strftime('%Y-%m-%d')
        all_events = self.supabase.get_events()
        return [e for e in all_events if e['date'] >= today]

    def _search_direct(self, query: str) -> List[Dict[str, Any]]:
        """Direct search implementation."""
        all_events = self.supabase.get_events()
        query_lower = query.lower()
        return [e for e in all_events if query_lower in e['title'].lower() or (e.get('description') and query_lower in e['description'].lower())]
```

### Step 4.5: Implement QueryTool

Create `hf-space/tools/query_tool.py`:

```python
from typing import Dict, Any, List
from database.supabase_client import SupabaseClient


class QueryTool:
    """LangChain tool for cross-domain search."""

    def __init__(self, supabase: SupabaseClient):
        self.supabase = supabase
        self.name = "query_tool"
        self.description = """
        Search across all tables (tasks, events, transactions) simultaneously.

        Use this tool when:
        - The user's query is general and might apply to multiple domains
        - You need to find information from tasks, events, or finances
        - The user asks "what do I have" or "show me everything"

        Returns results from all relevant tables in a structured format.
        """

    async def execute(self, input_str: str) -> str:
        """Execute cross-domain search."""
        query = input_str.lower()

        # Search across all tables
        task_results = self._search_tasks(query)
        event_results = self._search_events(query)
        transaction_results = self._search_transactions(query)

        # Build response
        response_parts = []

        if task_results:
            response_parts.append(f"📋 **Tasks** ({len(task_results)} found)")
            for task in task_results[:5]:
                response_parts.append(f"  • {task['title']}")
            response_parts.append("")

        if event_results:
            response_parts.append(f"📅 **Events** ({len(event_results)} found)")
            for event in event_results[:5]:
                response_parts.append(f"  • {event['title']} on {event['date']}")
            response_parts.append("")

        if transaction_results:
            response_parts.append(f"💳 **Transactions** ({len(transaction_results)} found)")
            for t in transaction_results[:5]:
                emoji = "💰" if t['type'] == 'income' else "💸"
                response_parts.append(f"  {emoji} {t['title']}: ${t['amount']}")

        if not response_parts:
            return f"🔍 No results found for '{input_str}'."

        return "\n".join(response_parts)

    def _search_tasks(self, query: str) -> List[Dict[str, Any]]:
        """Search tasks."""
        tasks = self.supabase.get_tasks()
        return [t for t in tasks if query in t['title'].lower() or (t.get('description') and query in t['description'].lower())]

    def _search_events(self, query: str) -> List[Dict[str, Any]]:
        """Search events."""
        events = self.supabase.get_events()
        return [e for e in events if query in e['title'].lower() or (e.get('description') and query in e['description'].lower())]

    def _search_transactions(self, query: str) -> List[Dict[str, Any]]:
        """Search transactions."""
        transactions = self.supabase.get_transactions()
        return [t for t in transactions if query in t['title'].lower() or query in t['category'].lower()]
```

### Step 4.6: Integrate Tools with LangChain

Update `hf-space/app.py` to integrate LangChain:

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
    description="AI-powered productivity backend with LangChain + Ollama"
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

# Simple tool registry for AI routing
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
        "tools": list(TOOL_REGISTRY.keys())
    }


@app.get("/health")
async def health_check():
    try:
        supabase.check_connection()
        return {
            "status": "healthy",
            "database": "connected",
            "tools": len(TOOL_REGISTRY)
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))


class ChatRequest(BaseModel):
    message: str
    chat_history: Optional[List[Dict[str, str]]] = None


class ChatResponse(BaseModel):
    response: str
    tool_used: Optional[str] = None


@app.post("/api/chat/completions", response_model=ChatResponse)
async def chat_completion(request: ChatRequest):
    """
    Process chat message with LangChain tools.
    For now, uses simple keyword matching. Will be enhanced with LangChain agent in future.
    """
    from datetime import datetime

    message = request.message.lower()
    tool_used = None
    response = ""

    try:
        # Simple routing based on keywords
        if any(word in message for word in ['task', 'todo', 'todo']):
            response = await task_tool.execute(request.message)
            tool_used = "task_tool"
        elif any(word in message for word in ['expense', 'income', 'money', 'transaction', 'spend', 'balance']):
            response = await finance_tool.execute(request.message)
            tool_used = "finance_tool"
        elif any(word in message for word in ['event', 'meeting', 'calendar', 'schedule', 'reminder']):
            response = await calendar_tool.execute(request.message)
            tool_used = "calendar_tool"
        elif any(word in message for word in ['search', 'find', 'what', 'show']):
            response = await query_tool.execute(request.message)
            tool_used = "query_tool"
        else:
            response = await query_tool.execute(request.message)
            tool_used = "query_tool"

        return ChatResponse(
            response=response,
            tool_used=tool_used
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

### Step 4.7: Deploy and Test

1. **Upload Updated Files to Hugging Face**
   - Push updated `app.py`
   - Push all tool files

2. **Wait for Rebuild**
   - Monitor build logs
   - Wait for deployment to complete

3. **Test Chat with Natural Language**

```bash
# Test task creation
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"message": "Create a high priority task to finish the report"}'

# Test finance query
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"message": "What is my balance?"}'

# Test calendar query
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"message": "What do I have scheduled today?"}'

# Test search
curl -X POST https://huggingface.co/spaces/[username]/nexus-backend/api/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"message": "Search for report"}'
```

---

## ✅ Validation Checklist

### Required Validation

- [ ] **All tools implemented**
  - [ ] TaskTool created
  - [ ] FinanceTool created
  - [ ] CalendarTool created
  - [ ] QueryTool created

- [ ] **Tools integrated with app.py**
  - [ ] Tools initialized
  - [ ] Tool registry created
  - [ ] Chat endpoint uses tools

- [ ] **Task operations working**
  - [ ] Can create tasks
  - [ ] Can read tasks
  - [ ] Can update tasks
  - [ ] Can delete tasks
  - [ ] Can search tasks

- [ ] **Finance operations working**
  - [ ] Can create transactions
  - [ ] Can read transactions
  - [ ] Can get balance summary

- [ ] **Calendar operations working**
  - [ ] Can create events
  - [ ] Can read events
  - [ ] Can get today's events
  - [ ] Can get upcoming events

- [ ] **Natural language processing**
  - [ ] Understands "create task"
  - [ ] Understands "what's my balance"
  - [ ] Understands "what's on my calendar"
  - [ ] Understands search queries

---

## 🔧 Troubleshooting

### Issue 1: Tool returns "I couldn't understand"
**Solution**: Check `_parse_input` method logic, ensure keywords match.

### Issue 2: Database operations failing
**Solution**: Verify Supabase connection and table structure.

### Issue 3: Response format inconsistent
**Solution**: Standardize response formatting across all tools.

### Issue 4: "Module not found" for tools
**Solution**: Ensure `__init__.py` files exist in all directories.

---

## 📋 Deliverables

After completing this step, you should have:

1. **LangChain Tools**
   - TaskTool with full CRUD
   - FinanceTool with full CRUD
   - CalendarTool with full CRUD
   - QueryTool for cross-domain search

2. **Updated Backend**
   - Tools integrated with FastAPI
   - Chat endpoint uses tools
   - Natural language routing working

3. **Test Results**
   - All tool operations tested
   - Natural language commands verified

---

## 🚀 Next Step

Proceed to **Step 05: Telegram Bot Integration**

[step-05-telegram-bot.md](./step-05-telegram-bot.md)

---

*Last Updated: 2025-01-16*
*Status: Ready to Implement*
