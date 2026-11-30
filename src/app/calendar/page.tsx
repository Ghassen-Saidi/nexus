'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/app-layout';

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  type: string;
  createdAt: string;
  updatedAt: string;
}

export default function CalendarPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [todayEvents, setTodayEvents] = useState<Event[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [pastEvents, setPastEvents] = useState<Event[]>([]);
  const [currentEventType, setCurrentEventType] = useState('meeting');
  const [newEventTitle, setNewEventTitle] = useState('');

  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/proxy/events');
      const data = await response.json();

      // Handle different response formats
      let allData: Event[] = [];
      if (Array.isArray(data)) {
        allData = data;
      } else if (data && Array.isArray(data.data)) {
        allData = data.data;
      } else if (data && data.error) {
        console.error('API error:', data.error);
        allData = [];
      }

      // Filter events on client side
      const today = new Date().toISOString().split('T')[0];

      setTodayEvents(allData.filter((e: Event) => e.date === today));
      setUpcomingEvents(allData.filter((e: Event) => e.date > today));
      setPastEvents(allData.filter((e: Event) => e.date < today));
      setEvents(allData);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setEvents([]);
      setTodayEvents([]);
      setUpcomingEvents([]);
      setPastEvents([]);
    }
  };

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addEvent = async () => {
    if (!newEventTitle.trim()) return;

    try {
      await fetch('/api/proxy/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newEventTitle,
          description: '',
          date: new Date().toISOString().split('T')[0],
          time: '09:00',
          duration: '1h',
          type: currentEventType,
        }),
      });

      setNewEventTitle('');
      fetchEvents();
    } catch (error) {
      console.error('Failed to create event:', error);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'meeting': return 'bg-[#135bec] text-white';
      case 'reminder': return 'bg-[#f59e0b] text-white';
      case 'deadline': return 'bg-[#ef4444] text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  const createEventCard = (event: Event) => {
    const dateStr = new Date(event.date).toISOString().split('T')[0];
    return (
      <div key={event.id} className="card p-4 border-white/5 hover:border-white/10 transition-colors">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h4 className="font-mono text-sm font-semibold text-white truncate">{event.title}</h4>
              <span className={`badge ${getTypeColor(event.type)}`}>{event.type}</span>
            </div>
            <p className="text-[10px] font-mono text-slate-400 mb-2 line-clamp-2">{event.description}</p>
            <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
              <div className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">calendar_today</span><span>{dateStr}</span></div>
              <div className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">schedule</span><span>{event.time}</span></div>
              <div className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">timer</span><span>{event.duration}</span></div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AppLayout title="Time Flow" subtitle="CALENDAR_SCHEDULING">
      <div className="p-8 space-y-6">
        {/* Add Event */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#00f5ff]">event</span>
            <h3 className="font-mono text-sm font-bold uppercase tracking-tight">New Event</h3>
          </div>
          <div className="flex gap-3">
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentEventType('meeting')}
                className={`tab-button ${currentEventType === 'meeting' ? 'active bg-[#135bec] text-white' : ''}`}
              >
                Meeting
              </button>
              <button
                onClick={() => setCurrentEventType('reminder')}
                className={`tab-button ${currentEventType === 'reminder' ? 'active bg-[#f59e0b] text-white' : ''}`}
              >
                Reminder
              </button>
              <button
                onClick={() => setCurrentEventType('deadline')}
                className={`tab-button ${currentEventType === 'deadline' ? 'active bg-[#ef4444] text-white' : ''}`}
              >
                Deadline
              </button>
            </div>
            <input
              type="text"
              value={newEventTitle}
              onChange={(e) => setNewEventTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addEvent()}
              className="input flex-1"
              placeholder="Enter event title..."
            />
            <button onClick={addEvent} className="bg-[#00f5ff] hover:bg-[#00f5ff]/80 text-black font-mono px-4 py-2 rounded-lg font-medium">
              <span className="material-symbols-outlined">add</span>
            </button>
          </div>
        </div>

        {/* Event Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card border-l-4 border-l-[#10b981]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Today</p>
            <h4 className="text-3xl font-bold font-mono text-white">{todayEvents.length}</h4>
          </div>
          <div className="card border-l-4 border-l-[#00f5ff]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Upcoming</p>
            <h4 className="text-3xl font-bold font-mono text-white">{upcomingEvents.length}</h4>
          </div>
          <div className="card border-l-4 border-l-[#ff00ff]">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Past Events</p>
            <h4 className="text-3xl font-bold font-mono text-white">{pastEvents.length}</h4>
          </div>
        </div>

        {/* Today's Events */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-black/40">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#10b981]">today</span>
              <h3 className="text-[#10b981] font-mono text-xs font-bold uppercase tracking-widest">Today's Events</h3>
              <span className="badge bg-[#10b981] text-white ml-auto">{todayEvents.length}</span>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[200px] overflow-y-auto">
            {todayEvents.length === 0 ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-slate-600 text-4xl mb-2">event_busy</span>
                <p className="text-slate-500 font-mono text-xs">No events today</p>
              </div>
            ) : (
              todayEvents.map(createEventCard)
            )}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-white/10 bg-black/40">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00f5ff]">upcoming</span>
              <h3 className="text-[#00f5ff] font-mono text-xs font-bold uppercase tracking-widest">Upcoming Events</h3>
              <span className="badge bg-[#00f5ff] text-black ml-auto">{upcomingEvents.length}</span>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-slate-600 text-4xl mb-2">event_available</span>
                <p className="text-slate-500 font-mono text-xs">No upcoming events</p>
              </div>
            ) : (
              upcomingEvents.map(createEventCard)
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
