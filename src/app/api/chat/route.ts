import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

const HUGGINGFACE_API_URL = process.env.HUGGINGFACE_API_URL || 'https://anu-bis-nexus-backend.hf.space/api/chat/completions';

// Default system prompt for Nexus AI
const NEXUS_SYSTEM_PROMPT = `You are Nexus AI. You are an AI-powered productivity assistant for the Nexus OS command center. 

You help users with:
- Task Management: Create, update, and query tasks
- Calendar Scheduling: Create and manage events
- Financial Tracking: Track income and expenses
- General Q&A: Answer questions and provide assistance

When users ask about tasks, events, or finances, return only JSON with:
- intent: The type of action (create_task, create_event, create_transaction, query_tasks, etc.)
- data: The relevant data (title, priority, dueDate, amount, category, etc.)
- response: A friendly message to the user

For general questions, provide helpful and friendly responses in natural language.`;

// POST send message to AI
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, systemPrompt } = body;

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Save user message to database
    await db.chatMessage.create({
      data: {
        role: 'user',
        content: message,
      },
    });

    // Build messages array - ALWAYS include system prompt
    const messages = [
      {
        role: 'system',
        content: systemPrompt || NEXUS_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: message,
      },
    ];

    // Build request payload
    const requestBody = {
      model: 'llama3',
      messages,
      temperature: 0.3,
    };

    // Log the request being sent to Hugging Face Space
    console.log('='.repeat(60));
    console.log('📤 REQUEST SENT TO HUGGING FACE SPACE:');
    console.log('URL:', HUGGINGFACE_API_URL);
    console.log('Method: POST');
    console.log('Headers:', { 'Content-Type': 'application/json' });
    console.log('Body (JSON):');
    console.log(JSON.stringify(requestBody, null, 2));
    console.log('='.repeat(60));

    // Call Hugging Face Space API
    const response = await fetch(HUGGINGFACE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    // Log the response from Hugging Face Space
    console.log('📥 RESPONSE FROM HUGGING FACE SPACE:');
    console.log('Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error Response:', errorText);
      throw new Error(`Hugging Face API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Response Body (JSON):');
    console.log(JSON.stringify(data, null, 2));
    console.log('='.repeat(60));

    const aiResponse = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

    // Save AI response to database
    await db.chatMessage.create({
      data: {
        role: 'assistant',
        content: aiResponse,
      },
    });

    return NextResponse.json({
      response: aiResponse,
    });
  } catch (error) {
    console.error('❌ CHAT API ERROR:');
    console.error('Error:', error);
    console.log('='.repeat(60));
    return NextResponse.json(
      { error: 'Failed to get AI response', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// GET chat history
export async function GET() {
  try {
    const messages = await db.chatMessage.findMany({
      orderBy: { timestamp: 'asc' },
      take: 100, // Limit to last 100 messages
    });

    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch chat history' }, { status: 500 });
  }
}

// DELETE chat history
export async function DELETE() {
  try {
    await db.chatMessage.deleteMany({});

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to clear chat history' }, { status: 500 });
  }
}
