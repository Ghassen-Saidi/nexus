import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET all transactions or summary
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const summary = searchParams.get('summary');

    const transactions = await db.transaction.findMany({
      orderBy: { date: 'desc' },
    });

    if (summary === 'true') {
      const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const expenses = Math.abs(
        transactions
          .filter(t => t.type === 'expense')
          .reduce((sum, t) => sum + t.amount, 0)
      );
      const balance = income - expenses;

      return NextResponse.json({
        income,
        expenses,
        balance,
        count: transactions.length,
      });
    }

    return NextResponse.json(transactions);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

// POST create transaction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, amount, category, type, date } = body;

    if (!title || !amount || !category) {
      return NextResponse.json({ error: 'Title, amount, and category are required' }, { status: 400 });
    }

    const transaction = await db.transaction.create({
      data: {
        title,
        amount: parseFloat(amount),
        category,
        type: type || (amount >= 0 ? 'income' : 'expense'),
        date: date ? new Date(date) : new Date(),
      },
    });

    return NextResponse.json(transaction);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}

// PUT update transaction
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, amount, category, type, date } = body;

    if (!id) {
      return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 });
    }

    const transaction = await db.transaction.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(amount !== undefined && { amount: parseFloat(amount) }),
        ...(category && { category }),
        ...(type && { type }),
        ...(date && { date: new Date(date) }),
      },
    });

    return NextResponse.json(transaction);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}

// DELETE transaction
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Transaction ID is required' }, { status: 400 });
    }

    await db.transaction.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
