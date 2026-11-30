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
