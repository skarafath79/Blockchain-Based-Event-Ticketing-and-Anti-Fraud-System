import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, QrCode, Ticket, XCircle } from 'lucide-react';
import { DashboardShell } from '../components/Layout';
import { QrScannerWidget } from '../components/QrScannerWidget';
import { useAuth } from '../context/AuthContext';
import {
  subscribePublicEvents,
  subscribeStaffCheckIns,
} from '../services/firestoreService';
import type { CheckInRecord, EventItem } from '../../shared/types';

export function StaffDashboardPage() {
  const { firebaseUser } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribePublicEvents(setEvents);
    const u2 = subscribeStaffCheckIns(firebaseUser.uid, setCheckIns);
    return () => {
      u1();
      u2();
    };
  }, [firebaseUser]);

  const selectedEvent = events.find((e) => e.eventId === selectedEventId);
  const validScans = checkIns.filter((c) => c.status === 'VALID').length;
  const duplicateScans = checkIns.filter((c) => c.status === 'DUPLICATE').length;
  const invalidScans = checkIns.filter((c) => c.status === 'INVALID').length;

  return (
    <DashboardShell
      title="Staff Gate Dashboard"
      subtitle="Verify attendee QR passes and prevent duplicate entry"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Successful Check-ins</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {validScans}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Duplicate Scans Blocked</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {duplicateScans}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Invalid Tickets Rejected</span>
            <XCircle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {invalidScans}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">
              {selectedEvent ? 'Selected Event Sold' : 'Active Events'}
            </span>
            <Ticket className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {selectedEvent
              ? `${selectedEvent.ticketsSold} / ${selectedEvent.capacity}`
              : events.length}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <QrScannerWidget
          events={events}
          selectedEventId={selectedEventId}
          onEventChange={setSelectedEventId}
        />
      </div>

      <div className="mt-8 rounded-xl border border-slate-800 bg-[#0b1122] p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold text-white">
            Recent Gate Scan Activity
          </h3>
          <Link to="/staff/history" className="text-xs font-medium text-indigo-300 hover:underline">
            View full history →
          </Link>
        </div>
        <CheckInTable rows={checkIns.slice(0, 8)} />
      </div>
    </DashboardShell>
  );
}

export function StaffScannerPage() {
  const { firebaseUser } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    const u1 = subscribePublicEvents(setEvents);
    const u2 = subscribeStaffCheckIns(firebaseUser.uid, setCheckIns);
    return () => {
      u1();
      u2();
    };
  }, [firebaseUser]);

  return (
    <DashboardShell title="QR Gate Scanner" subtitle="Continuous multi-ticket gate verification">
      <QrScannerWidget
        events={events}
        selectedEventId={selectedEventId}
        onEventChange={setSelectedEventId}
      />

      <div className="mt-8 rounded-xl border border-slate-800 bg-[#0b1122] p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Latest Scans
        </h3>
        <CheckInTable rows={checkIns.slice(0, 10)} />
      </div>
    </DashboardShell>
  );
}

export function StaffHistoryPage() {
  const { firebaseUser } = useAuth();
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'VALID' | 'DUPLICATE' | 'INVALID'>('ALL');

  useEffect(() => {
    if (!firebaseUser) return;
    return subscribeStaffCheckIns(firebaseUser.uid, setCheckIns);
  }, [firebaseUser]);

  const filtered =
    filter === 'ALL' ? checkIns : checkIns.filter((c) => c.status === filter);

  return (
    <DashboardShell title="Scan History" subtitle="Complete gate check-in and rejection log">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-lg bg-[#0b1122] border border-slate-800 p-1">
          {(['ALL', 'VALID', 'DUPLICATE', 'INVALID'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                filter === tab ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <Link
          to="/staff/scanner"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
        >
          <QrCode className="h-4 w-4" />
          Open Scanner
        </Link>
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0b1122] overflow-hidden">
        <CheckInTable rows={filtered} />
      </div>
    </DashboardShell>
  );
}

export function CheckInTable({ rows }: { rows: CheckInRecord[] }) {
  if (rows.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        No QR scan attempts recorded yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
          <tr>
            <th className="px-4 py-3 font-medium">Ticket ID</th>
            <th className="px-4 py-3 font-medium">Holder</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Details</th>
            <th className="px-4 py-3 font-medium">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {rows.map((row) => (
            <tr key={row.checkInId} className="hover:bg-slate-800/30">
              <td className="px-4 py-3 font-mono text-xs text-indigo-300">{row.ticketId}</td>
              <td className="px-4 py-3 text-slate-100">{row.holderName}</td>
              <td className="px-4 py-3 text-xs font-semibold">
                <span
                  className={
                    row.status === 'VALID'
                      ? 'text-emerald-400'
                      : row.status === 'DUPLICATE'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                  }
                >
                  {row.status}
                </span>
              </td>
              <td className="px-4 py-3 text-xs text-slate-300">{row.reason}</td>
              <td className="px-4 py-3 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                {row.scanTime?.toDate ? row.scanTime.toDate().toLocaleString() : 'Just now'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
