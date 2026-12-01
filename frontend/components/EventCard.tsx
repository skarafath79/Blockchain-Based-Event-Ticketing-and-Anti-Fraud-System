import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventItem } from '../../shared/types';
import { formatCurrencyINR } from '../../shared/constants';

export function EventCard({
  event,
  onBookClick,
}: {
  event: EventItem;
  onBookClick?: (event: EventItem) => void;
}) {
  const [imgError, setImgError] = useState(false);
  const available = Math.max(0, event.capacity - event.ticketsSold);
  const isSoldOut = event.status === 'Sold Out' || available === 0;
  const isUnavailable = event.status === 'Cancelled' || event.status === 'Completed';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-[#0b1122] transition-colors hover:border-indigo-500/40">
      <Link to={`/events/${event.eventId}`} className="relative aspect-video w-full overflow-hidden bg-[#0e1730]">
        {!imgError && event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#101a38] via-[#0c1328] to-[#1a1236] p-4 text-center">
            <Ticket className="h-8 w-8 text-indigo-400/70 mb-2" />
            <span className="text-xs font-medium text-slate-300">{event.category}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1122] via-transparent to-transparent opacity-80" />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="text-indigo-300 font-medium">{event.category}</span>
          <span aria-hidden="true">·</span>
          <span>{event.date}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isSoldOut
                ? 'text-amber-400 font-medium'
                : isUnavailable
                  ? 'text-rose-400 font-medium'
                  : 'text-emerald-400 font-medium'
            }
          >
            {isSoldOut ? 'Sold Out' : event.status}
          </span>
        </div>

        <Link to={`/events/${event.eventId}`} className="mt-2 block">
          <h3 className="font-display text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
            {event.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-slate-400 line-clamp-2 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="tabular-nums">
              {event.date} · {event.startTime} – {event.endTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-white tabular-nums">
              {formatCurrencyINR(event.ticketPrice)}
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              {available} of {event.capacity} left
            </p>
          </div>

          {onBookClick ? (
            <button
              type="button"
              disabled={isSoldOut || isUnavailable}
              onClick={() => onBookClick(event)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {isSoldOut ? 'Sold Out' : isUnavailable ? event.status : 'Book Now'}
            </button>
          ) : (
            <Link
              to={`/events/${event.eventId}`}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
            >
              {isSoldOut ? 'View Event' : 'Book Now'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
