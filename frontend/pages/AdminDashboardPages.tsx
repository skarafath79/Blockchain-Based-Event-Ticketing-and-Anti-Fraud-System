import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Ban,
  Blocks,
  Calendar,
  CheckCircle2,
  Download,
  IndianRupee,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { DashboardShell } from '../components/Layout';
import { QrScannerWidget } from '../components/QrScannerWidget';
import { CheckInTable } from './StaffPages';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  cancelTicketByAdmin,
  subscribeAllCollection,
  subscribeAllEventsAdmin,
  updateUserRoleByAdmin,
} from '../services/firestoreService';
import {
  fetchBlockchainStatus,
  fetchPaymentConfig,
  verifyTicketOnBlockchainApi,
} from '../services/apiService';
import { formatCurrencyINR } from '../../shared/constants';
import type {
  AuditLogRecord,
  BlockchainRecord,
  BlockchainSystemStatus,
  BookingRecord,
  CheckInRecord,
  EventItem,
  PaymentRecord,
  TicketRecord,
  UserProfile,
  UserRole,
} from '../../shared/types';

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);

  useEffect(() => {
    const u1 = subscribeAllEventsAdmin(setEvents);
    const u2 = subscribeAllCollection<BookingRecord>('bookings', setBookings);
    const u3 = subscribeAllCollection<TicketRecord>('tickets', setTickets);
    const u4 = subscribeAllCollection<CheckInRecord>('checkIns', setCheckIns);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalSold = events.reduce((sum, e) => sum + (e.ticketsSold || 0), 0);
  const totalCapacity = events.reduce((sum, e) => sum + (e.capacity || 0), 0);
  const availableTickets = Math.max(0, totalCapacity - totalSold);
  const checkedInCount = tickets.filter((t) => t.checkInStatus === 'CheckedIn').length;
  const fraudAttempts = checkIns.filter(
    (c) => c.status === 'DUPLICATE' || c.status === 'INVALID'
  ).length;

  const chartData = events.map((ev) => ({
    name: ev.name.length > 18 ? ev.name.slice(0, 18) + '…' : ev.name,
    sold: ev.ticketsSold,
    revenue: ev.ticketsSold * ev.ticketPrice,
    remaining: Math.max(0, ev.capacity - ev.ticketsSold),
  }));

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle="Real-time ticket sales, revenue, capacity, and anti-fraud telemetry"
    >
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard label="Total Events" value={String(events.length)} icon={Calendar} />
        <KpiCard label="Total Tickets Sold" value={String(totalSold)} icon={Ticket} />
        <KpiCard label="Total Revenue" value={formatCurrencyINR(totalRevenue)} icon={IndianRupee} />
        <KpiCard label="Available Tickets" value={String(availableTickets)} icon={Ticket} />
        <KpiCard
          label="Tickets Checked In"
          value={String(checkedInCount)}
          icon={CheckCircle2}
          accent="text-emerald-400"
        />
        <KpiCard
          label="Fraud / Duplicate Attempts"
          value={String(fraudAttempts)}
          icon={AlertTriangle}
          accent="text-amber-400"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Ticket Sales by Event
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b1122',
                    borderColor: '#334155',
                    borderRadius: 8,
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="sold" name="Tickets Sold" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="remaining" name="Available" fill="#1e293b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Revenue by Event (INR)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b1122',
                    borderColor: '#334155',
                    borderRadius: 8,
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Bookings & Verification Activity */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-white">Recent Bookings</h3>
            <Link to="/admin/bookings" className="text-xs text-indigo-300 hover:underline">
              View all →
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-400">No bookings recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-800/70 text-sm">
              {bookings.slice(0, 5).map((b) => (
                <div key={b.bookingId} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-white">{b.holderName}</p>
                    <p className="text-xs text-slate-400">
                      {b.eventName} · {b.quantity} ticket(s)
                    </p>
                  </div>
                  <p className="font-semibold text-emerald-400 tabular-nums">
                    {formatCurrencyINR(b.totalAmount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-white">
              Latest Gate Verification Activity
            </h3>
            <Link to="/admin/scanner" className="text-xs text-indigo-300 hover:underline">
              Open Scanner →
            </Link>
          </div>
          <CheckInTable rows={checkIns.slice(0, 5)} />
        </div>
      </div>
    </DashboardShell>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  accent = 'text-indigo-400',
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
      <div className="flex items-center justify-between text-slate-400">
        <span className="text-xs font-medium">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">{value}</p>
    </div>
  );
}

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    return subscribeAllCollection<BookingRecord>('bookings', setBookings);
  }, []);

  const filtered = bookings.filter((b) => {
    const q = search.toLowerCase();
    return (
      !q ||
      b.bookingId.toLowerCase().includes(q) ||
      b.holderName.toLowerCase().includes(q) ||
      b.eventName.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell title="All Bookings" subtitle="Monitor customer bookings and payment confirmation">
      <div className="mb-4 max-w-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by booking ID, holder, or event..."
          className="w-full rounded-lg border border-slate-700 bg-[#0b1122] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Booking ID</th>
              <th className="px-4 py-3 font-medium">Holder</th>
              <th className="px-4 py-3 font-medium">Event</th>
              <th className="px-4 py-3 font-medium text-right">Qty</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No matching bookings found.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.bookingId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">{b.bookingId}</td>
                  <td className="px-4 py-3 text-white">{b.holderName}</td>
                  <td className="px-4 py-3 text-slate-300">{b.eventName}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{b.quantity}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-white">
                    {formatCurrencyINR(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-emerald-400">
                    {b.paymentStatus}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-200">{b.bookingStatus}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

export function AdminTicketsPage() {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    return subscribeAllCollection<TicketRecord>('tickets', setTickets);
  }, []);

  const filtered = tickets.filter((t) => {
    const q = search.toLowerCase();
    return (
      !q ||
      t.ticketId.toLowerCase().includes(q) ||
      t.holderName.toLowerCase().includes(q) ||
      t.eventName.toLowerCase().includes(q)
    );
  });

  const handleCancel = async (t: TicketRecord) => {
    if (!firebaseUser) return;
    try {
      await cancelTicketByAdmin(t, firebaseUser.uid);
      showToast('success', 'Ticket Cancelled', `${t.ticketId} revoked.`);
    } catch (err) {
      showToast('error', 'Cancel Failed', err instanceof Error ? err.message : 'Unable to cancel');
    }
  };

  return (
    <DashboardShell title="Issued Tickets" subtitle="Inspect digital passes, check-in state, and revoke invalid tickets">
      <div className="mb-4 max-w-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ticket ID, holder, or event..."
          className="w-full rounded-lg border border-slate-700 bg-[#0b1122] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Ticket ID</th>
              <th className="px-4 py-3 font-medium">Holder</th>
              <th className="px-4 py-3 font-medium">Event</th>
              <th className="px-4 py-3 font-medium">Ticket Status</th>
              <th className="px-4 py-3 font-medium">Check-in</th>
              <th className="px-4 py-3 font-medium">Mode</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No tickets found.
                </td>
              </tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.ticketId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">
                    <Link to={`/user/tickets/${t.ticketId}`} className="hover:underline">
                      {t.ticketId}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-white">{t.holderName}</td>
                  <td className="px-4 py-3 text-slate-300">{t.eventName}</td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span
                      className={
                        t.ticketStatus === 'Valid'
                          ? 'text-emerald-400'
                          : t.ticketStatus === 'Used'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }
                    >
                      {t.ticketStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">{t.checkInStatus}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{t.blockchainMode}</td>
                  <td className="px-4 py-3 text-right">
                    {t.ticketStatus === 'Valid' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(t)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Ban className="h-3 w-3" />
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

export function AdminScannerPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');

  useEffect(() => {
    const u1 = subscribeAllEventsAdmin(setEvents);
    const u2 = subscribeAllCollection<CheckInRecord>('checkIns', (rows) => {
      const sorted = [...rows].sort((a, b) => {
        const ta = a.scanTime?.toMillis ? a.scanTime.toMillis() : 0;
        const tb = b.scanTime?.toMillis ? b.scanTime.toMillis() : 0;
        return tb - ta;
      });
      setCheckIns(sorted);
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  return (
    <DashboardShell title="Admin QR Scanner" subtitle="Verify attendee passes and audit duplicate attempts">
      <QrScannerWidget
        events={events}
        selectedEventId={selectedEventId}
        onEventChange={setSelectedEventId}
      />
      <div className="mt-8 rounded-xl border border-slate-800 bg-[#0b1122] p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          All Gate Scan History
        </h3>
        <CheckInTable rows={checkIns.slice(0, 15)} />
      </div>
    </DashboardShell>
  );
}

export function AdminUsersPage() {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    return subscribeAllCollection<UserProfile>('users', setUsers);
  }, []);

  const handleRoleChange = async (target: UserProfile, role: UserRole) => {
    if (!firebaseUser) return;
    try {
      await updateUserRoleByAdmin(target.uid, role, firebaseUser.uid);
      showToast('success', 'Role Updated', `${target.fullName} is now ${role}.`);
    } catch (err) {
      showToast('error', 'Role Update Failed', err instanceof Error ? err.message : 'Failed');
    }
  };

  return (
    <DashboardShell title="User & Role Management" subtitle="Assign Customer, Gate Staff, or Admin permissions">
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">User ID</th>
              <th className="px-4 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {users.map((u) => (
              <tr key={u.uid} className="hover:bg-slate-800/30">
                <td className="px-4 py-3 font-medium text-white">{u.fullName}</td>
                <td className="px-4 py-3 text-slate-300">{u.email}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-400">{u.uid}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                    className="rounded-lg border border-slate-700 bg-[#070b18] px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="customer">customer</option>
                    <option value="staff">staff</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

export function AdminAnalyticsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);

  const [eventFilter, setEventFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    const u1 = subscribeAllEventsAdmin(setEvents);
    const u2 = subscribeAllCollection<TicketRecord>('tickets', setTickets);
    const u3 = subscribeAllCollection<PaymentRecord>('payments', setPayments);
    const u4 = subscribeAllCollection<CheckInRecord>('checkIns', setCheckIns);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (eventFilter && t.eventId !== eventFilter) return false;
      if (statusFilter && t.ticketStatus !== statusFilter) return false;
      if (dateFilter && t.createdAt?.toDate) {
        const d = t.createdAt.toDate().toISOString().slice(0, 10);
        if (d !== dateFilter) return false;
      }
      return true;
    });
  }, [tickets, eventFilter, statusFilter, dateFilter]);

  const validTickets = filteredTickets.filter((t) => t.ticketStatus === 'Valid').length;
  const usedTickets = filteredTickets.filter((t) => t.ticketStatus === 'Used').length;
  const cancelledTickets = filteredTickets.filter((t) => t.ticketStatus === 'Cancelled').length;
  const duplicateAttempts = checkIns.filter(
    (c) => c.status === 'DUPLICATE' && (!eventFilter || c.eventId === eventFilter)
  ).length;
  const invalidAttempts = checkIns.filter(
    (c) => c.status === 'INVALID' && (!eventFilter || c.eventId === eventFilter)
  ).length;
  const successfulCheckIns = checkIns.filter(
    (c) => c.status === 'VALID' && (!eventFilter || c.eventId === eventFilter)
  ).length;

  const paymentDist = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of payments) {
      counts[p.paymentStatus] = (counts[p.paymentStatus] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [payments]);

  const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444'];

  const handleExportCsv = () => {
    const header = [
      'TicketID',
      'BookingID',
      'EventName',
      'HolderName',
      'PriceINR',
      'PaymentStatus',
      'TicketStatus',
      'CheckInStatus',
      'BlockchainMode',
      'TxHash',
    ];
    const rows = filteredTickets.map((t) =>
      [
        t.ticketId,
        t.bookingId,
        `"${t.eventName.replace(/"/g, '""')}"`,
        `"${t.holderName.replace(/"/g, '""')}"`,
        t.ticketPrice,
        t.paymentStatus,
        t.ticketStatus,
        t.checkInStatus,
        t.blockchainMode,
        t.blockchainTxHash,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blockticket_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      title="Analytics & Anti-Fraud Reports"
      subtitle="Sales metrics, check-in telemetry, fraud attempts, and CSV export"
    >
      {/* Filter & CSV Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b1122] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2 text-xs text-white"
          >
            <option value="">All Events</option>
            {events.map((e) => (
              <option key={e.eventId} value={e.eventId}>
                {e.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2 text-xs text-white"
          >
            <option value="">All Ticket Statuses</option>
            <option value="Valid">Valid</option>
            <option value="Used">Used</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2 text-xs text-white"
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Anti-Fraud Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        <KpiCard label="Valid Tickets" value={String(validTickets)} icon={Ticket} accent="text-emerald-400" />
        <KpiCard label="Tickets Used" value={String(usedTickets)} icon={CheckCircle2} />
        <KpiCard label="Successful Check-ins" value={String(successfulCheckIns)} icon={ShieldCheck} accent="text-emerald-400" />
        <KpiCard label="Duplicate Attempts" value={String(duplicateAttempts)} icon={AlertTriangle} accent="text-amber-400" />
        <KpiCard label="Invalid Tickets" value={String(invalidAttempts)} icon={ShieldAlert} accent="text-rose-400" />
        <KpiCard label="Cancelled Tickets" value={String(cancelledTickets)} icon={Ban} accent="text-rose-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Event Popularity (Sold vs Capacity)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={events.map((e) => ({
                  name: e.name.slice(0, 16),
                  sold: e.ticketsSold,
                  capacity: e.capacity,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b1122',
                    borderColor: '#334155',
                    borderRadius: 8,
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="sold" name="Sold" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capacity" name="Capacity" fill="#334155" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Payment Status &amp; Fraud Scan Breakdown
          </h3>
          <div className="h-64 flex items-center justify-center">
            {paymentDist.length === 0 ? (
              <p className="text-sm text-slate-400">No payment records yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {paymentDist.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b1122',
                      borderColor: '#334155',
                      borderRadius: 8,
                      color: '#f8fafc',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export function AdminBlockchainPage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<BlockchainRecord[]>([]);
  const [chainStatus, setChainStatus] = useState<BlockchainSystemStatus | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  useEffect(() => {
    fetchBlockchainStatus().then(setChainStatus).catch(() => null);
    return subscribeAllCollection<BlockchainRecord>('blockchainRecords', setRecords);
  }, []);

  const handleVerify = async (rec: BlockchainRecord) => {
    setVerifyingId(rec.recordId);
    try {
      const res = await verifyTicketOnBlockchainApi({
        ticketId: rec.ticketId,
        ticketHash: rec.ticketHash,
      });
      showToast(
        res.verified ? 'success' : 'warning',
        res.mode === 'HARDHAT_LOCAL' ? 'On-Chain Verification' : 'Simulated Ledger Verification',
        `Ticket ${rec.ticketId}: ${res.hashMatches ? 'Hash Verified' : 'Mismatch'} (${res.isUsed ? 'Checked In' : 'Active'})`
      );
    } catch (err) {
      showToast('error', 'Verification Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <DashboardShell
      title="Blockchain Records"
      subtitle="Cryptographic ticket hashes, smart contract registry, and on-chain verification"
    >
      {chainStatus && (
        <div
          className={`mb-6 rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
            chainStatus.mode === 'HARDHAT_LOCAL'
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : 'border-amber-500/40 bg-amber-950/20'
          }`}
        >
          <div className="flex items-center gap-3">
            <Blocks
              className={`h-5 w-5 ${
                chainStatus.mode === 'HARDHAT_LOCAL' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-white">
                {chainStatus.mode === 'HARDHAT_LOCAL'
                  ? 'Connected to Hardhat Local Blockchain'
                  : 'Simulated Blockchain Mode Active'}
              </p>
              <p className="text-xs text-slate-300">
                Network: {chainStatus.network} · Contract: <span className="font-mono">{chainStatus.contractAddress}</span>
              </p>
            </div>
          </div>
          {chainStatus.blockNumber !== null && (
            <span className="font-mono text-xs text-emerald-300 tabular-nums">
              Block #{chainStatus.blockNumber}
            </span>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Ticket ID</th>
              <th className="px-4 py-3 font-medium">Ticket Hash</th>
              <th className="px-4 py-3 font-medium">Network</th>
              <th className="px-4 py-3 font-medium">Tx Hash</th>
              <th className="px-4 py-3 font-medium">Reg. Status</th>
              <th className="px-4 py-3 font-medium">Verification</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No blockchain ticket records yet.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.recordId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">{r.ticketId}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">
                    {r.ticketHash.slice(0, 18)}…
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">{r.network}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">
                    {r.transactionHash.slice(0, 18)}…
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={
                        r.registrationStatus === 'Registered'
                          ? 'text-emerald-400 font-medium'
                          : 'text-amber-400 font-medium'
                      }
                    >
                      {r.registrationStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-200">{r.verificationStatus}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={verifyingId === r.recordId}
                      onClick={() => handleVerify(r)}
                      className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-50"
                    >
                      {verifyingId === r.recordId ? 'Checking...' : 'Verify on Blockchain'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

export function AdminSettingsPage() {
  const [chainStatus, setChainStatus] = useState<BlockchainSystemStatus | null>(null);
  const [paymentMode, setPaymentMode] = useState<string>('Checking...');
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  useEffect(() => {
    fetchBlockchainStatus().then(setChainStatus).catch(() => null);
    fetchPaymentConfig()
      .then((res) => setPaymentMode(res.mode))
      .catch(() => setPaymentMode('DEMO PAYMENT Mode'));
    return subscribeAllCollection<AuditLogRecord>('auditLogs', (rows) => {
      const sorted = [...rows].sort((a, b) => {
        const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      });
      setAuditLogs(sorted);
    });
  }, []);

  return (
    <DashboardShell title="System Settings & Audit Logs" subtitle="Runtime configuration and immutable security audit trail">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-2">
          <h3 className="font-display text-base font-semibold text-white">Blockchain Node</h3>
          <p className="text-sm text-slate-300">
            Mode: <span className="font-mono text-indigo-300">{chainStatus?.mode || 'Checking...'}</span>
          </p>
          <p className="text-xs text-slate-400">Network: {chainStatus?.network || '...'}</p>
          <p className="text-xs text-slate-400 font-mono break-all">
            Contract: {chainStatus?.contractAddress || '...'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-2">
          <h3 className="font-display text-base font-semibold text-white">Payment Gateway</h3>
          <p className="text-sm text-slate-300">
            Active Provider: <span className="font-mono text-emerald-300">{paymentMode}</span>
          </p>
          <p className="text-xs text-slate-400">
            Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server environment to switch to Razorpay Test Mode.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0b1122] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h3 className="font-display text-base font-semibold text-white">Security Audit Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {auditLogs.slice(0, 25).map((log) => (
                <tr key={log.logId} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-300">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">
                    {log.actorId.slice(0, 12)}…
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{log.targetId}</td>
                  <td className="px-4 py-3 text-xs text-slate-300">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
