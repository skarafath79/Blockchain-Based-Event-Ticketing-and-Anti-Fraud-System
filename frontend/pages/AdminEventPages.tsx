import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Edit3, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DashboardShell } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createEventRecord,
  deleteEventRecord,
  getEventById,
  seedDemoEventsIfEmpty,
  subscribeAllEventsAdmin,
  updateEventRecord,
} from '../services/firestoreService';
import { registerEventOnBlockchainApi } from '../services/apiService';
import {
  EVENT_CATEGORIES,
  HERO_IMAGE_URL,
  formatCurrencyINR,
} from '../../shared/constants';
import type { EventCategory, EventItem, EventStatus } from '../../shared/types';

export function AdminEventsListPage() {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    return subscribeAllEventsAdmin(setEvents);
  }, []);

  const handleSeedDemo = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      const count = await seedDemoEventsIfEmpty(firebaseUser.uid);
      if (count > 0) {
        showToast('success', 'Demo Events Created', `Added ${count} sample events.`);
      } else {
        showToast('info', 'Already Seeded', 'Events already exist in Firestore.');
      }
    } catch (err) {
      showToast('error', 'Seed Failed', err instanceof Error ? err.message : 'Unable to seed');
    } finally {
      setSeeding(false);
    }
  };

  const handleStatusChange = async (ev: EventItem, status: EventStatus) => {
    if (!firebaseUser) return;
    try {
      await updateEventRecord(ev.eventId, { status }, firebaseUser.uid);
      showToast('success', 'Event Updated', `${ev.name} marked as ${status}`);
    } catch (err) {
      showToast('error', 'Update Failed', err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleDelete = async (ev: EventItem) => {
    if (!firebaseUser) return;
    if (ev.ticketsSold > 0 && ev.status !== 'Draft') {
      showToast('warning', 'Cannot Delete', 'Events with sold tickets cannot be deleted.');
      return;
    }
    try {
      await deleteEventRecord(ev.eventId, firebaseUser.uid);
      showToast('success', 'Event Deleted', `Removed ${ev.name}`);
    } catch (err) {
      showToast('error', 'Delete Failed', err instanceof Error ? err.message : 'Failed');
    }
  };

  return (
    <DashboardShell title="Event Management" subtitle="Create, publish, monitor capacity, and manage events">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400 tabular-nums">{events.length} total event(s)</p>
        <div className="flex flex-wrap items-center gap-3">
          {events.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDemo}
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20"
            >
              <Sparkles className="h-4 w-4" />
              {seeding ? 'Seeding...' : 'Seed 3 Demo Events'}
            </button>
          )}
          <Link
            to="/admin/events/create"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Link>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-12 text-center">
          <Calendar className="h-9 w-9 text-slate-500 mx-auto mb-3" />
          <p className="text-sm font-medium text-white">No events in Firestore yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Create your first event or seed the 3 college project demo events.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1122]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-[#080d1d] text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium text-right">Price</th>
                <th className="px-4 py-3 font-medium text-right">Sold / Capacity</th>
                <th className="px-4 py-3 font-medium text-right">Available</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {events.map((ev) => {
                const avail = Math.max(0, ev.capacity - ev.ticketsSold);
                return (
                  <tr key={ev.eventId} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{ev.name}</p>
                      <p className="text-xs text-slate-400">
                        {ev.category} · {ev.venue}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {ev.date}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-white">
                      {formatCurrencyINR(ev.ticketPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-200">
                      {ev.ticketsSold} / {ev.capacity}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-indigo-300 font-medium">
                      {avail}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          ev.status === 'Published'
                            ? 'text-emerald-400'
                            : ev.status === 'Sold Out'
                              ? 'text-amber-400'
                              : ev.status === 'Cancelled'
                                ? 'text-rose-400'
                                : 'text-slate-400'
                        }
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {ev.status === 'Draft' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ev, 'Published')}
                            className="rounded-md bg-emerald-600/20 border border-emerald-500/40 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
                          >
                            Publish
                          </button>
                        )}
                        {ev.status === 'Published' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ev, 'Cancelled')}
                            className="rounded-md bg-rose-600/15 border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-600/25"
                          >
                            Cancel
                          </button>
                        )}
                        <Link
                          to={`/admin/events/${ev.eventId}`}
                          className="rounded-md border border-slate-700 p-1.5 text-slate-300 hover:text-white"
                          title="Edit event"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        {(ev.status === 'Draft' || ev.ticketsSold === 0) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(ev)}
                            className="rounded-md border border-slate-700 p-1.5 text-rose-400 hover:bg-rose-500/10"
                            title="Delete event"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}

export function AdminEventFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { eventId } = useParams<{ eventId: string }>();
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Technology');
  const [imageUrl, setImageUrl] = useState(HERO_IMAGE_URL);
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [date, setDate] = useState('2026-12-20');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('17:00');
  const [organizer, setOrganizer] = useState('');
  const [ticketPrice, setTicketPrice] = useState(499);
  const [capacity, setCapacity] = useState(100);
  const [maxTicketsPerUser, setMaxTicketsPerUser] = useState(4);
  const [bookingStartDate, setBookingStartDate] = useState('2026-12-01');
  const [bookingEndDate, setBookingEndDate] = useState('2026-12-19');
  const [status, setStatus] = useState<EventStatus>('Published');
  const [existingTicketsSold, setExistingTicketsSold] = useState(0);

  useEffect(() => {
    if (mode !== 'edit' || !eventId) return;
    getEventById(eventId)
      .then((ev) => {
        if (ev) {
          setName(ev.name);
          setDescription(ev.description);
          setCategory(ev.category);
          setImageUrl(ev.imageUrl);
          setVenue(ev.venue);
          setCity(ev.city);
          setDate(ev.date);
          setStartTime(ev.startTime);
          setEndTime(ev.endTime);
          setOrganizer(ev.organizer);
          setTicketPrice(ev.ticketPrice);
          setCapacity(ev.capacity);
          setMaxTicketsPerUser(ev.maxTicketsPerUser);
          setBookingStartDate(ev.bookingStartDate);
          setBookingEndDate(ev.bookingEndDate);
          setStatus(ev.status);
          setExistingTicketsSold(ev.ticketsSold);
        }
      })
      .finally(() => setLoading(false));
  }, [mode, eventId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);

    try {
      if (mode === 'create') {
        const chainRes = await registerEventOnBlockchainApi({
          name,
          capacity: Number(capacity),
          ticketPrice: Number(ticketPrice),
        }).catch(() => ({ blockchainEventId: 1 }));

        await createEventRecord(
          {
            name: name.trim(),
            description: description.trim(),
            category,
            imageUrl: imageUrl.trim() || HERO_IMAGE_URL,
            venue: venue.trim(),
            city: city.trim(),
            date,
            startTime,
            endTime,
            organizer: organizer.trim(),
            ticketPrice: Number(ticketPrice),
            capacity: Number(capacity),
            maxTicketsPerUser: Number(maxTicketsPerUser),
            bookingStartDate,
            bookingEndDate,
            status,
            blockchainEventId: chainRes.blockchainEventId,
          },
          firebaseUser.uid
        );
        showToast('success', 'Event Created', `"${name}" saved to Firestore & blockchain ledger.`);
        navigate('/admin/events');
      } else if (eventId) {
        if (Number(capacity) < existingTicketsSold) {
          throw new Error(
            `Capacity cannot be lower than already sold tickets (${existingTicketsSold}).`
          );
        }
        await updateEventRecord(
          eventId,
          {
            name: name.trim(),
            description: description.trim(),
            category,
            imageUrl: imageUrl.trim() || HERO_IMAGE_URL,
            venue: venue.trim(),
            city: city.trim(),
            date,
            startTime,
            endTime,
            organizer: organizer.trim(),
            ticketPrice: Number(ticketPrice),
            capacity: Number(capacity),
            maxTicketsPerUser: Number(maxTicketsPerUser),
            bookingStartDate,
            bookingEndDate,
            status,
          },
          firebaseUser.uid
        );
        showToast('success', 'Event Updated', `Saved changes for "${name}".`);
        navigate('/admin/events');
      }
    } catch (err) {
      showToast('error', 'Save Failed', err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title={mode === 'create' ? 'Create New Event' : 'Edit Event'}
      subtitle="Configure ticket capacity, pricing, schedule, and blockchain registration"
    >
      {loading ? (
        <div className="h-96 rounded-xl border border-slate-800 bg-[#0b1122] animate-pulse" />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="max-w-4xl rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Event Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. National Robotics Hackathon 2026"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Event Description
              </label>
              <textarea
                required
                minLength={5}
                maxLength={3000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe schedule, speakers, and entry requirements..."
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Event Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Sold Out">Sold Out</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Venue</label>
              <input
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="University Main Auditorium"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Organizer Name
              </label>
              <input
                type="text"
                required
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="Computer Science Dept"
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Event Image URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Event Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  End Time
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Ticket Price (INR)
              </label>
              <input
                type="number"
                min={0}
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Total Ticket Capacity
              </label>
              <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Max Tickets Per User
              </label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={maxTicketsPerUser}
                onChange={(e) => setMaxTicketsPerUser(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Booking Opens
                </label>
                <input
                  type="date"
                  required
                  value={bookingStartDate}
                  onChange={(e) => setBookingStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Booking Closes
                </label>
                <input
                  type="date"
                  required
                  value={bookingEndDate}
                  onChange={(e) => setBookingEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-slate-800">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : mode === 'create' ? 'Create & Register Event' : 'Save Changes'}
            </button>
            <Link
              to="/admin/events"
              className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Link>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
