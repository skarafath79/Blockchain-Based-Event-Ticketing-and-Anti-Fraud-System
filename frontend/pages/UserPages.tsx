import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard, Receipt, Ticket } from 'lucide-react';
import { DashboardShell } from '../components/Layout';
import { TicketCard } from '../components/TicketCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  getBlockchainRecordByTicketId,
  getEventById,
  getTicketById,
  subscribePublicEvents,
  subscribeUserBookings,
  subscribeUserPayments,
  subscribeUserTickets,
} from '../services/firestoreService';
import { formatCurrencyINR } from '../../shared/constants';
import type {
  BlockchainRecord,
  BookingRecord,
  EventItem,
  PaymentRecord,
  TicketRecord,
} from '../../shared/types';

export function UserDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribeUserBookings(firebaseUser.uid, setBookings);
    const u2 = subscribeUserTickets(firebaseUser.uid, setTickets);
    const u3 = subscribePublicEvents(setEvents);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [firebaseUser]);

  const totalSpending = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const ticketsUsed = tickets.filter((t) => t.ticketStatus === 'Used').length;
  const eventMap = new Map(events.map((e) => [e.eventId, e]));

  return (
    <DashboardShell
      title="Customer Dashboard"
      subtitle={`Signed in as ${profile?.fullName || ''}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Upcoming Events</span>
            <Calendar className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {events.filter((e) => e.status === 'Published').length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Tickets Purchased</span>
            <Ticket className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {tickets.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Tickets Used</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {ticketsUsed}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total Spending</span>
            <CreditCard className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {formatCurrencyINR(totalSpending)}
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">
            Your Active QR Tickets
          </h2>
          <Link to="/user/tickets" className="text-xs font-medium text-indigo-300 hover:underline">
            View all tickets →
          </Link>
        </div>

        {tickets.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-10 text-center">
            <p className="text-sm font-medium text-white">No tickets booked yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Explore upcoming events and book a verified pass to see your QR tickets here.
            </p>
            <Link
              to="/events"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Explore Events
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.slice(0, 3).map((t) => (
              <TicketCard key={t.ticketId} ticket={t} event={eventMap.get(t.eventId)} />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function UserBookingsPage() {
  const { firebaseUser } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    return subscribeUserBookings(firebaseUser.uid, setBookings);
  }, [firebaseUser]);

  return (
    <DashboardShell title="My Bookings" subtitle="Confirmed event reservations">
      {bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-10 text-center">
          <Receipt className="h-8 w-8 text-slate-500 mx-auto mb-3" />
          <p className="text-sm font-medium text-white">No bookings found</p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Booking ID</th>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium">Holder</th>
                <th className="px-4 py-3 font-medium text-right">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {bookings.map((b) => (
                <tr key={b.bookingId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">{b.bookingId}</td>
                  <td className="px-4 py-3 font-medium text-white">{b.eventName}</td>
                  <td className="px-4 py-3 text-slate-300">{b.holderName}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{b.quantity}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-white">
                    {formatCurrencyINR(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-emerald-400 text-xs font-medium">
                    {b.paymentStatus}
                  </td>
                  <td className="px-4 py-3 text-slate-200 text-xs">{b.bookingStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}

export function UserTicketsPage() {
  const { firebaseUser } = useAuth();
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribeUserTickets(firebaseUser.uid, setTickets);
    const u2 = subscribePublicEvents(setEvents);
    return () => {
      u1();
      u2();
    };
  }, [firebaseUser]);

  const eventMap = new Map(events.map((e) => [e.eventId, e]));

  return (
    <DashboardShell title="My Digital Tickets" subtitle="Present your unique QR code at event entry">
      {tickets.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-10 text-center">
          <Ticket className="h-8 w-8 text-slate-500 mx-auto mb-3" />
          <p className="text-sm font-medium text-white">You have no tickets yet</p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
          >
            Book an Event
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {tickets.map((t) => (
            <TicketCard key={t.ticketId} ticket={t} event={eventMap.get(t.eventId)} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

export function UserTicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [event, setEvent] = useState<EventItem | undefined>(undefined);
  const [bcRecord, setBcRecord] = useState<BlockchainRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ticketId) return;
    setLoading(true);
    Promise.all([
      getTicketById(ticketId),
      getBlockchainRecordByTicketId(ticketId),
    ])
      .then(async ([t, bc]) => {
        setTicket(t);
        setBcRecord(bc);
        if (t) {
          const ev = await getEventById(t.eventId);
          if (ev) setEvent(ev);
        }
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  return (
    <DashboardShell title="Ticket Pass Details" subtitle={ticketId}>
      {loading ? (
        <div className="h-64 rounded-xl border border-slate-800 bg-[#0b1122] animate-pulse" />
      ) : !ticket ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-10 text-center">
          <p className="text-sm text-slate-300">Ticket not found.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <TicketCard ticket={ticket} event={event} compact />

          {bcRecord && (
            <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">
                Blockchain Verification Record
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-slate-400">Network</dt>
                  <dd className="mt-1 text-slate-100">{bcRecord.network}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Contract Address</dt>
                  <dd className="mt-1 font-mono text-slate-100 break-all">
                    {bcRecord.contractAddress}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Cryptographic Ticket Hash</dt>
                  <dd className="mt-1 font-mono text-indigo-300 break-all">
                    {bcRecord.ticketHash}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Transaction Hash</dt>
                  <dd className="mt-1 font-mono text-emerald-300 break-all">
                    {bcRecord.transactionHash}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export function UserPaymentsPage() {
  const { firebaseUser } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    return subscribeUserPayments(firebaseUser.uid, setPayments);
  }, [firebaseUser]);

  return (
    <DashboardShell title="Payment History" subtitle="Verified gateway and demo transactions">
      {payments.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-10 text-center">
          <p className="text-sm text-slate-400">No payments recorded yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Payment ID</th>
                <th className="px-4 py-3 font-medium">Booking ID</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">Transaction Ref</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {payments.map((p) => (
                <tr key={p.paymentId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">{p.paymentId}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{p.bookingId}</td>
                  <td className="px-4 py-3 text-slate-200">{p.provider}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">
                    {p.providerTransactionId}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-white font-medium">
                    {formatCurrencyINR(p.amount)}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-emerald-400">
                    {p.paymentStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}

export function UserProfilePage() {
  const { profile, refreshProfileName } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.fullName) setFullName(profile.fullName);
  }, [profile?.fullName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      await refreshProfileName(fullName.trim());
      showToast('success', 'Profile Updated', 'Your display name has been saved.');
    } catch (err) {
      showToast('error', 'Update Failed', err instanceof Error ? err.message : 'Unable to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title="My Profile" subtitle="Manage your account details">
      <div className="max-w-xl rounded-xl border border-slate-800 bg-[#0b1122] p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="w-full rounded-lg border border-slate-800 bg-[#060914] px-3.5 py-2.5 text-sm text-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Assigned Role</label>
            <input
              type="text"
              disabled
              value={(profile?.role || 'customer').toUpperCase()}
              className="w-full rounded-lg border border-slate-800 bg-[#060914] px-3.5 py-2.5 text-sm font-mono text-indigo-300"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
