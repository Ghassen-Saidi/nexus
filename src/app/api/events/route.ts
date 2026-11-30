import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET all events or filter by date
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter'); // today, upcoming, past

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const events = await db.event.findMany({
      orderBy: { date: 'asc' },
    });

    let filteredEvents = events;

    if (filter === 'today') {
      const todayStr = today.toISOString().split('T')[0];
      filteredEvents = events.filter(e => {
        const eventDate = new Date(e.date).toISOString().split('T')[0];
        return eventDate === todayStr;
      });
    } else if (filter === 'upcoming') {
      filteredEvents = events.filter(e => new Date(e.date) > today);
    } else if (filter === 'past') {
      filteredEvents = events.filter(e => new Date(e.date) < today);
    }

    return NextResponse.json(filteredEvents);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

// POST create event
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, date, time, duration, type } = body;

    if (!title || !date) {
      return NextResponse.json({ error: 'Title and date are required' }, { status: 400 });
    }

    const event = await db.event.create({
      data: {
        title,
        description: description || '',
        date: new Date(date),
        time: time || '09:00',
        duration: duration || '1h',
        type: type || 'meeting',
      },
    });

    return NextResponse.json(event);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}

// PUT update event
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, description, date, time, duration, type } = body;

    if (!id) {
      return NextResponse.json({ error: 'Event ID is required' }, { status: 400 });
    }

    const event = await db.event.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(date && { date: new Date(date) }),
        ...(time && { time }),
        ...(duration && { duration }),
        ...(type && { type }),
      },
    });

    return NextResponse.json(event);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}

// DELETE event
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Event ID is required' }, { status: 400 });
    }

    await db.event.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
