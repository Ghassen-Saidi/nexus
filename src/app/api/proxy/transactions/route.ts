import { NextRequest, NextResponse } from 'next/server';
import { proxyRequest } from '@/lib/api/proxy';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');

    const filters: Record<string, string> = {};
    if (type) filters.type = type;
    if (category) filters.category = category;

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'read',
        data: { filters },
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data || []);
  } catch (error) {
    console.error('Get transactions error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await proxyRequest('/api/direct/transaction', {
      method: 'POST',
      body: JSON.stringify({
        operation: 'create',
        data: body,
      }),
    });

    const data = await response.json();
    return NextResponse.json(data.data);
  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    );
  }
}
