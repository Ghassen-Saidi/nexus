# Hugging Face Space Deployment Guide

## Summary of Fixes

The Hugging Face Space backend had two critical issues:

1. **Syntax Error**: Missing closing quote in `/app/llm/agent.py` line 142
2. **LangChain Compatibility**: Using `create_tool_calling_agent()` which requires `.bind_tools()` method that Ollama doesn't support

## Solution Implemented

We've fixed both issues in the local `hf-space/` folder:

### 1. Created New LangChain Agent (`hf-space/llm/agent.py`)
- Uses `initialize_agent()` with `ZERO_SHOT_REACT_DESCRIPTION` agent type
- Compatible with Ollama LLM (doesn't require `.bind_tools()`)
- Proper error handling and fallback mechanisms

### 2. Updated All Tools with LangChain Integration
- **TaskTool**: Added `get_langchain_tools()` method
- **FinanceTool**: Added `get_langchain_tools()` method
- **CalendarTool**: Added `get_langchain_tools()` method
- **QueryTool**: Added `get_langchain_tools()` method

### 3. Updated Main Application (`hf-space/app.py`)
- Now initializes LangChain agent on startup
- Chat endpoint tries agent first, falls back to keyword routing
- Proper error handling - app continues even if agent fails

### 4. Updated Dependencies (`hf-space/requirements.txt`)
- Using stable, compatible versions:
  - `langchain==0.1.20`
  - `langchain-community==0.0.38` (includes Ollama support)
  - `langchain-core==0.1.52`
  - Note: Using `langchain_community.llms.Ollama` instead of separate `langchain-ollama` package to avoid version conflicts

## Deployment Instructions

### Step 1: Prepare Your Local Files

All the fixed code is already in your local `hf-space/` folder. You need to upload these files to your Hugging Face Space.

### Step 2: Update Hugging Face Space

**Option A: Using Git (Recommended)**

1. Clone your Hugging Face Space repository:
   ```bash
   git clone https://huggingface.co/spaces/anu-bis/nexus-updated-backend
   cd nexus-updated-backend
   ```

2. Copy the fixed files from your local project:
   ```bash
   # Copy the new llm folder
   cp -r /home/z/my-project/hf-space/llm .

   # Update the tools
   cp /home/z/my-project/hf-space/tools/*.py tools/

   # Update app.py
   cp /home/z/my-project/hf-space/app.py .

   # Update requirements.txt
   cp /home/z/my-project/hf-space/requirements.txt .
   ```

3. Commit and push changes:
   ```bash
   git add .
   git commit -m "Fix LangChain agent initialization and syntax errors"
   git push
   ```

**Option B: Using Hugging Face Web Interface**

1. Go to your Hugging Face Space: https://huggingface.co/spaces/anu-bis/nexus-updated-backend

2. Click on "Files" tab

3. Upload/update the following files:
   - `app.py` (from `/home/z/my-project/hf-space/app.py`)
   - `requirements.txt` (from `/home/z/my-project/hf-space/requirements.txt`)
   - All files in `tools/` folder (from `/home/z/my-project/hf-space/tools/`)

4. Create new folder `llm/` and upload:
   - `llm/__init__.py` (from `/home/z/my-project/hf-space/llm/__init__.py`)
   - `llm/agent.py` (from `/home/z/my-project/hf-space/llm/agent.py`)

5. The Space will automatically rebuild and restart

### Step 3: Verify Deployment

1. Wait for the Space to rebuild (usually 2-5 minutes)

2. Check the root endpoint:
   ```bash
   curl https://anu-bis-nexus-updated-backend.hf.space/
   ```

   Expected response:
   ```json
   {
     "status": "online",
     "service": "Nexus OS Backend",
     "version": "2.0.0",
     "agent": "available",
     "tools": ["task", "finance", "calendar", "query"],
     "telegram_bot": "not configured"
   }
   ```

   **Note**: The `"agent": "available"` field confirms the LangChain agent initialized successfully.

3. Test the chat endpoint:
   ```bash
   curl -X POST https://anu-bis-nexus-updated-backend.hf.space/api/chat/completions \
     -H "Content-Type: application/json" \
     -d '{"message": "Create a task to test the system"}'
   ```

### Step 4: Test Frontend Connection

The Next.js frontend is already configured to connect to your Hugging Face Space. The `.env` file has been updated with:

```env
NEXT_PUBLIC_HF_SPACE_URL=https://anu-bis-nexus-updated-backend.hf.space
HUGGINGFACE_API_URL=https://anu-bis-nexus-updated-backend.hf.space
```

To test the connection:

1. Start the development server:
   ```bash
   cd /home/z/my-project
   bun run dev
   ```

2. Open the Preview Panel on the right

3. Navigate to any page that uses AI chat

4. Send a test message like "Create a task called 'Test task'"

## Troubleshooting

### Issue: Agent shows as "not available"

**Solution**: Check the Hugging Face Space logs:
1. Go to your Space on Hugging Face
2. Click on "Logs" tab
3. Look for errors during startup

Common causes:
- Ollama not running (should start automatically in Docker)
- LangChain version conflicts
- Missing dependencies

### Issue: Dependency conflicts during installation

**Solution**: The requirements.txt has been updated with compatible versions that avoid conflicts:
- `langchain==0.1.20`
- `langchain-community==0.0.38` (includes built-in Ollama support)
- `langchain-core==0.1.52`

**Key Change**: We're now using `Ollama` from `langchain_community.llms` instead of the separate `langchain-ollama` package. This avoids version conflicts because `langchain-ollama` requires newer versions of `langchain-core` that are incompatible with the stable 0.1.x series.

Make sure you're using the updated requirements.txt from `/home/z/my-project/hf-space/requirements.txt` and the updated agent.py from `/home/z/my-project/hf-space/llm/agent.py`.

### Issue: Chat returns 503 Service Unavailable

**Solution**: This means the agent failed to initialize. Check:
1. Space logs for initialization errors
2. Ensure `langchain-ollama` is installed (check requirements.txt)
3. Verify Ollama is accessible

### Issue: LangChain import errors

**Solution**: The Space will rebuild automatically after you update `requirements.txt`. Wait for the rebuild to complete before testing.

## Key Changes Explained

### Why `initialize_agent()` instead of `create_tool_calling_agent()`?

`create_tool_calling_agent()` is a newer LangChain function that requires LLMs to implement the `.bind_tools()` method. However, Ollama's LLM wrapper doesn't support this method, causing the error:

```
ValueError: This function requires a .bind_tools method be implemented on the LLM.
```

`initialize_agent()` with `ZERO_SHOT_REACT_DESCRIPTION` is a more traditional approach that works with any LLM, including Ollama. It uses the ReAct (Reasoning + Acting) pattern where the agent:
1. Thinks about what to do
2. Chooses a tool
3. Observes the result
4. Repeats until it has the answer

### Why the fallback mechanism?

The app now has two levels of fallback:
1. **First level**: Try LangChain agent, if it fails, use keyword routing
2. **Second level**: If keyword routing fails, return a helpful error message

This ensures the app remains functional even if the agent has issues.

## Next Steps

Once the backend is deployed and working:

1. **Test AI Capabilities**:
   - Try natural language queries like "What tasks do I have?"
   - Test task creation: "Create a high priority task to finish the report"
   - Test finance: "Add an expense of $50 for groceries"
   - Test calendar: "Schedule a meeting tomorrow at 2pm"

2. **Monitor Performance**:
   - Check response times
   - Review Space logs for errors
   - Track tool usage

3. **Optimize as Needed**:
   - Adjust LLM temperature for more/less creativity
   - Fine-tune tool descriptions for better selection
   - Add more tools as needed

## Support

If you encounter issues:

1. Check Hugging Face Space logs
2. Verify all files were uploaded correctly
3. Ensure Ollama model (llama3) is downloaded
4. Review the error messages in the logs

The fixed code should resolve the syntax error and LangChain compatibility issues. The backend should now initialize successfully and provide AI-powered chat capabilities.
