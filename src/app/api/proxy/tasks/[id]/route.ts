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
