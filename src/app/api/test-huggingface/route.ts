import { NextRequest, NextResponse } from 'next/server';

const HUGGINGFACE_API_URL = process.env.HUGGINGFACE_API_URL || 'https://anu-bis-nexus-backend.hf.space/api/chat/completions';

export async function GET() {
  const startTime = Date.now();

  try {
    console.log('[Test] Starting connection test to:', HUGGINGFACE_API_URL);

    // Try a simple test request
    const testBody = {
      model: 'llama3',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant.'
        },
        {
          role: 'user',
          content: 'Hello! Just testing the connection.'
        }
      ],
      temperature: 0.3,
    };

    console.log('[Test] Sending request:', JSON.stringify(testBody, null, 2));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000); // 1 minute timeout for test

    const response = await fetch(HUGGINGFACE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testBody),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const duration = Date.now() - startTime;
    console.log(`[Test] Response received in ${duration}ms. Status: ${response.status}`);

    const responseText = await response.text();

    return NextResponse.json({
      success: response.ok,
      status: response.status,
      statusText: response.statusText,
      duration,
      url: HUGGINGFACE_API_URL,
      response: responseText,
      headers: Object.fromEntries(response.headers.entries()),
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error('[Test] Error:', error);

    let errorMessage = 'Unknown error';
    let errorStack = '';

    if (error instanceof Error) {
      errorMessage = error.message;
      errorStack = error.stack || '';

      if (error.name === 'AbortError') {
        errorMessage = 'Request timed out (60s). The Hugging Face Space may be waking up or down.';
      }
    }

    return NextResponse.json({
      success: false,
      error: errorMessage,
      stack: errorStack,
      duration,
      url: HUGGINGFACE_API_URL,
    }, { status: 500 });
  }
}
