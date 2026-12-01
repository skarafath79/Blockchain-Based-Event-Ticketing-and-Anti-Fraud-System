import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, ShieldCheck, Ticket, UserCheck } from 'lucide-react';
import { PublicFooter, PublicNavbar } from '../components/Layout';
import { BookingCheckoutModal } from '../components/BookingCheckoutModal';
import { getEventById } from '../services/firestoreService';
import { DEMO_EVENTS_SEED, formatCurrencyINR } from '../../shared/constants';
import type { EventItem } from '../../shared/types';
import { useAuth } from '../context/AuthContext';

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { firebaseUser } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    getEventById(eventId)
      .then((found) => {
        if (found) {
          setEvent(found);
        } else {
          const demo = DEMO_EVENTS_SEED.find((d) => d.eventId === eventId);
          setEvent(demo ? { ...demo, createdBy: 'system', createdAt: null } : null);
        }
      })
      .catch(() => {
        const demo = DEMO_EVENTS_SEED.find((d) => d.eventId === eventId);
        setEvent(demo ? { ...demo, createdBy: 'system', createdAt: null } : null);
      })
      .finally(() => setLoading(false));
  }, [eventId, showCheckout]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
        <PublicNavbar />
        <main className="flex-1 mx-auto max-w-5xl w-full px-6 py-12">
          <div className="h-96 rounded-2xl border border-slate-800 bg-[#0b1122] animate-pulse" />
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
        <PublicNavbar />
        <main className="flex-1 mx-auto max-w-4xl w-full px-6 py-20 text-center">
          <h1 className="font-display text-2xl font-bold text-white">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-400">
            The requested event could not be located.
          </p>
          <Link
            to="/events"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white"
          >
            Back to Events
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const available = Math.max(0, event.capacity - event.ticketsSold);
  const pct = Math.min(100, Math.round((event.ticketsSold / Math.max(1, event.capacity)) * 100));
  const isSoldOut = event.status === 'Sold Out' || available === 0;
  const isBookable = event.status === 'Published' && available > 0;

  return (
    <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-6xl w-full px-6 py-10">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1122]">
              <img
                src={event.imageUrl}
                alt={event.name}
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="text-indigo-300 font-medium">{event.category}</span>
                <span aria-hidden="true">·</span>
                <span>Organized by {event.organizer}</span>
                <span aria-hidden="true">·</span>
                <span className={isSoldOut ? 'text-amber-400 font-medium' : 'text-emerald-400 font-medium'}>
                  {isSoldOut ? 'Sold Out' : event.status}
                </span>
              </div>

              <h1 className="font-display text-3xl font-bold text-white">{event.name}</h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>

              <div className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Event Date</p>
                    <p className="text-slate-100 tabular-nums">{event.date}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Schedule</p>
                    <p className="text-slate-100 tabular-nums">
                      {event.startTime} – {event.endTime}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Venue</p>
                    <p className="text-slate-100">
                      {event.venue}, {event.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <UserCheck className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Booking Limit</p>
                    <p className="text-slate-100 tabular-nums">
                      Up to {event.maxTicketsPerUser} tickets per user
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-6 sticky top-24">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-slate-400">Ticket Price</p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums">
                    {formatCurrencyINR(event.ticketPrice)}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    isSoldOut ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {isSoldOut ? 'Sold Out' : 'Available'}
                </span>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#070b18] p-4">
                <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                  <span>Total Capacity: {event.capacity}</span>
                  <span>Tickets Sold: {event.ticketsSold}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-indigo-300 tabular-nums">
                  Available Tickets: {available}
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" />
                  <span>Unique cryptographic QR code generated per ticket</span>
                </div>
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-indigo-400 shrink-0" />
                  <span>Atomic booking lock prevents overselling capacity</span>
                </div>
              </div>

              {firebaseUser ? (
                <button
                  type="button"
                  disabled={!isBookable}
                  onClick={() => setShowCheckout(true)}
                  className="w-full rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                >
                  {isSoldOut ? 'SOLD OUT' : isBookable ? 'Book Tickets Now' : event.status}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
                >
                  Sign In to Book Tickets
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />

      {showCheckout && (
        <BookingCheckoutModal
          event={event}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </div>
  );
}
