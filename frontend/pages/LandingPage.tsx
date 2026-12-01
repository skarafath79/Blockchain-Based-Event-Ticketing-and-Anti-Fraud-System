import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, QrCode, ShieldCheck } from 'lucide-react';
import { PublicFooter, PublicNavbar } from '../components/Layout';
import { EventCard } from '../components/EventCard';
import { BookingCheckoutModal } from '../components/BookingCheckoutModal';
import { subscribePublicEvents } from '../services/firestoreService';
import {
  DEMO_EVENTS_SEED,
  HERO_IMAGE_URL,
  SECURITY_SCANNER_IMAGE_URL,
} from '../../shared/constants';
import type { EventItem } from '../../shared/types';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    const unsub = subscribePublicEvents((items) => {
      setEvents(items);
    });
    return () => unsub();
  }, []);

  const displayEvents: EventItem[] =
    events.length > 0
      ? events.slice(0, 3)
      : DEMO_EVENTS_SEED.map((d) => ({
          ...d,
          createdBy: 'system',
          createdAt: null,
        }));

  return (
    <div className="min-h-screen bg-[#060914] text-slate-100 flex flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80">
          <div className="mx-auto max-w-7xl px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-indigo-300">
                Ethereum Smart Contracts · Cryptographic QR Passes · Atomic Check-In
              </p>
              <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-white leading-[1.1] text-balance">
                Secure Event Ticketing Powered by Blockchain
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Book authentic event tickets, receive secure QR passes, and enjoy fraud-free event entry.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors whitespace-nowrap"
                >
                  Explore Events
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={firebaseUser ? '/user/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0b1122] px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Get Started
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1122]">
                <img
                  src={HERO_IMAGE_URL}
                  alt="Modern auditorium illuminated in deep navy and indigo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060914]/90 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
                  <span>One-Time Gate Verification</span>
                  <span className="font-mono text-indigo-300">EventTicketing.sol</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip */}
          <div className="border-t border-slate-800/80 bg-[#080d1d]">
            <div className="mx-auto max-w-7xl px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">100%</p>
                <p className="mt-1 text-xs text-slate-400">Atomic Capacity Lock</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">1-Time</p>
                <p className="mt-1 text-xs text-slate-400">QR Check-In Enforcement</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">HMAC + Keccak</p>
                <p className="mt-1 text-xs text-slate-400">Signed Ticket Tokens</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white tabular-nums">Zero PII</p>
                <p className="mt-1 text-xs text-slate-400">Stored Inside QR Payloads</p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Events */}
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Featured Events
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Verified events with real-time remaining seat capacity and instant QR issuance.
              </p>
            </div>
            <Link
              to="/events"
              className="text-sm font-medium text-indigo-300 hover:text-indigo-200 transition-colors whitespace-nowrap"
            >
              View all events →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayEvents.map((ev) => (
              <EventCard
                key={ev.eventId}
                event={ev}
                onBookClick={
                  events.length > 0 && firebaseUser
                    ? (item) => setSelectedEvent(item)
                    : undefined
                }
              />
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-slate-800/80 bg-[#080d1d] py-16 px-6">
          <div className="mx-auto max-w-7xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              How BlockTicket Works
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
              End-to-end architecture engineered to eliminate counterfeit passes, duplicate entry, and overselling.
            </p>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
                <p className="font-mono text-xs text-indigo-400">01.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  Select &amp; Reserve
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Choose an event and ticket quantity. Backend transactions validate per-user limits and remaining capacity.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
                <p className="font-mono text-xs text-indigo-400">02.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  Verify Payment
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Complete Razorpay Test or Demo Payment. Tickets are never generated unless server-side payment verification passes.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
                <p className="font-mono text-xs text-indigo-400">03.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  Register On-Chain
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Each ticket receives a unique Keccak-256 hash recorded via EventTicketing.sol and a signed QR token.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
                <p className="font-mono text-xs text-indigo-400">04.</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">
                  One-Time Gate Scan
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Gate staff scan the QR code to verify ownership and mark the pass USED atomically—blocking any duplicate scan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Blockchain Architecture */}
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1122]">
                <img
                  src={SECURITY_SCANNER_IMAGE_URL}
                  alt="Hardware gate ticket verification terminal"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Built-In Anti-Fraud Safeguards
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Every scan validates cryptographic authenticity, payment confirmation, event matching, and atomic check-in state before approving gate entry.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">Smart Contract Ledger</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Solidity EventTicketing.sol enforces capacity, ownership, and immutable check-in flags.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <QrCode className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">Tamper-Proof QR Passes</p>
                    <p className="text-xs text-slate-400 mt-1">
                      HMAC-SHA256 signed QR tokens carry zero personal data and fail immediately if altered.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Lock className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">Duplicate Scan Rejection</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Firestore transactions guarantee concurrent gate scans can never check in the same pass twice.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">Full Audit Trail</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Every booking, payment, blockchain hash, and rejected scan attempt is logged for review.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />

      {selectedEvent && (
        <BookingCheckoutModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}
