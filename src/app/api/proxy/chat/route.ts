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
