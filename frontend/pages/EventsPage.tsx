import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PublicFooter, PublicNavbar } from '../components/Layout';
import { EventCard } from '../components/EventCard';
import { BookingCheckoutModal } from '../components/BookingCheckoutModal';
import { subscribePublicEvents } from '../services/firestoreService';
import { DEMO_EVENTS_SEED, EVENT_CATEGORIES } from '../../shared/constants';
import type { EventItem } from '../../shared/types';
import { useAuth } from '../context/AuthContext';

export function EventsPage() {
  const { firebaseUser } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<'date_asc' | 'price_asc' | 'price_desc'>('date_asc');
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    const unsub = subscribePublicEvents((items) => {
      setEvents(items);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const effectiveEvents: EventItem[] =
    events.length > 0
      ? events
      : DEMO_EVENTS_SEED.map((d) => ({ ...d, createdBy: 'system', createdAt: null }));

  const filteredEvents = useMemo(() => {
    return effectiveEvents
      .filter((ev) => {
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q ||
          ev.name.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.city.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q);
        const matchesCategory = category === 'All' || ev.category === category;
        const matchesDate = !dateFilter || ev.date >= dateFilter;
        return matchesSearch && matchesCategory && matchesDate;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.ticketPrice - b.ticketPrice;
        if (sortBy === 'price_desc') return b.ticketPrice - a.ticketPrice;
        return a.date.localeCompare(b.date);
      });
  }, [effectiveEvents, search, category, dateFilter, sortBy]);

  const handleBookClick = (ev: EventItem) => {
    if (!firebaseUser) {
      navigate('/login');
      return;
    }
    if (events.length === 0) {
      navigate(`/events/${ev.eventId}`);
      return;
    }
    setBookingEvent(ev);
  };

  return (
    <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Explore Events</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Browse verified upcoming events with real-time capacity tracking.
            </p>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            Showing {filteredEvents.length} event(s)
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#0b1122] p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search event, venue, or city..."
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter events from date"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="date_asc">Sort by Date (Soonest first)</option>
                <option value="price_asc">Sort by Price (Low to High)</option>
                <option value="price_desc">Sort by Price (High to Low)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {['All', ...EVENT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#070b18] text-slate-300 border border-slate-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-xl border border-slate-800 bg-[#0b1122] animate-pulse" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-800 bg-[#0b1122] p-12 text-center">
            <h3 className="font-display text-lg font-semibold text-white">No matching events</h3>
            <p className="mt-2 text-sm text-slate-400">
              Try clearing your search query or selecting a different category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setDateFilter('');
              }}
              className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => (
              <EventCard key={ev.eventId} event={ev} onBookClick={handleBookClick} />
            ))}
          </div>
        )}
      </main>

      <PublicFooter />

      {bookingEvent && (
        <BookingCheckoutModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
        />
      )}
    </div>
  );
}
