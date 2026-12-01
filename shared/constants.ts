import type { EventCategory, EventItem } from './types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'skarafath79@gmail.com';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const FIELD_LIMITS = {
  ID_MAX: 128,
  FULL_NAME_MAX: 120,
  EMAIL_MAX: 200,
  EVENT_NAME_MAX: 140,
  EVENT_DESC_MAX: 3000,
  IMAGE_URL_MAX: 500,
  VENUE_MAX: 200,
  CITY_MAX: 100,
  ORGANIZER_MAX: 120,
  QR_TOKEN_MAX: 600,
  REASON_MAX: 240,
  AUDIT_DETAILS_MAX: 500,
} as const;

export const EVENT_CATEGORIES: EventCategory[] = [
  'Technology',
  'Workshop',
  'Cultural',
  'Conference',
  'Sports',
  'Music',
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_blockchain_ticket_1796139795778.jpg';
export const SECURITY_SCANNER_IMAGE_URL = '/src/assets/images/security_vault_visual_1796139796375.jpg';

export const DEMO_EVENTS_SEED: Omit<EventItem, 'createdBy' | 'createdAt'>[] = [
  {
    eventId: 'evt_tech_innovation_summit',
    name: 'Tech Innovation Summit',
    description:
      'Annual flagship university technology summit featuring keynotes on distributed ledgers, zero-trust cloud systems, robotics, and student startup showcases. Every pass is cryptographically signed and registered for fraud-proof single-entry gate check-in.',
    imageUrl: '/src/assets/images/event_tech_summit_1796139795121.jpg',
    category: 'Technology',
    venue: 'University Auditorium',
    city: 'Bengaluru',
    date: '2026-12-18',
    startTime: '09:30',
    endTime: '17:30',
    organizer: 'Dept. of Computer Science & Engineering',
    ticketPrice: 499,
    capacity: 100,
    ticketsSold: 0,
    maxTicketsPerUser: 4,
    bookingStartDate: '2026-11-01',
    bookingEndDate: '2026-12-17',
    status: 'Published',
    blockchainEventId: 1,
  },
  {
    eventId: 'evt_ai_ml_workshop',
    name: 'AI & Machine Learning Workshop',
    description:
      'Full-day hands-on engineering lab covering transformer architectures, model quantization, vector retrieval, and practical deployment pipelines. Bring your laptop for guided coding labs and live evaluation benchmarks.',
    imageUrl: '/src/assets/images/event_ai_workshop_1796139796284.jpg',
    category: 'Workshop',
    venue: 'Computer Science Lab',
    city: 'Bengaluru',
    date: '2026-12-22',
    startTime: '10:00',
    endTime: '16:30',
    organizer: 'AI Systems Research Society',
    ticketPrice: 299,
    capacity: 50,
    ticketsSold: 0,
    maxTicketsPerUser: 2,
    bookingStartDate: '2026-11-01',
    bookingEndDate: '2026-12-21',
    status: 'Published',
    blockchainEventId: 2,
  },
  {
    eventId: 'evt_college_cultural_fest',
    name: 'College Cultural Fest',
    description:
      'An open-air evening celebration of live indie bands, classical fusion ensembles, dance collectives, and campus culinary stalls under the stars at the main university amphitheater.',
    imageUrl: '/src/assets/images/event_cultural_fest_1796139796470.jpg',
    category: 'Cultural',
    venue: 'College Ground',
    city: 'Bengaluru',
    date: '2026-12-28',
    startTime: '17:00',
    endTime: '22:30',
    organizer: 'Student Cultural Council',
    ticketPrice: 199,
    capacity: 200,
    ticketsSold: 0,
    maxTicketsPerUser: 6,
    bookingStartDate: '2026-11-01',
    bookingEndDate: '2026-12-27',
    status: 'Published',
    blockchainEventId: 3,
  },
];

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
