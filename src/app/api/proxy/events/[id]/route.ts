import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { id } = params;

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'update',
        data: { id, ...body },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Update event error:', error);
    return NextResponse.json(
      { error: 'Failed to update event' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const response = await proxyRequest('/api/direct/event', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'delete',
        data: { id },
      }),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete event error:', error);
    return NextResponse.json(
      { error: 'Failed to delete event' },
      { status: 500 }
    );
  }
}
