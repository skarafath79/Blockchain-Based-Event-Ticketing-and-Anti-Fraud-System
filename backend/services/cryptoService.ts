import crypto from 'crypto';
import { ethers } from 'ethers';
import { ID_PATTERN } from '../../shared/constants';

const RUNTIME_SECRET =
  process.env.TICKET_SIGNING_SECRET && process.env.TICKET_SIGNING_SECRET.length >= 16
    ? process.env.TICKET_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

export function generateTicketId(): string {
  return `TKT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

export function generateBookingId(): string {
  return `BKG-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

export function generatePaymentId(): string {
  return `PAY-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

export function computeTicketHash(params: {
  ticketId: string;
  eventId: string;
  bookingId: string;
  userId: string;
  issuedAt: number;
}): string {
  const canonical = `${params.ticketId}|${params.eventId}|${params.bookingId}|${params.userId}|${params.issuedAt}`;
  return ethers.keccak256(ethers.toUtf8Bytes(canonical));
}

export function signQrToken(params: {
  ticketId: string;
  eventId: string;
  ticketHash: string;
}): string {
  const payloadObj = {
    t: params.ticketId,
    e: params.eventId,
    h: params.ticketHash.slice(0, 18),
    iat: Date.now(),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', RUNTIME_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export interface ParsedQrVerification {
  validFormat: boolean;
  signatureVerified: boolean;
  isSignedToken: boolean;
  ticketId: string;
  eventId?: string;
  hashPrefix?: string;
  reason?: string;
}

export function verifyQrPayload(rawInput: string): ParsedQrVerification {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 600) {
    return {
      validFormat: false,
      signatureVerified: false,
      isSignedToken: false,
      ticketId: '',
      reason: 'Empty or oversized QR/ticket payload',
    };
  }

  // Signed QR token format: <base64urlPayload>.<base64urlHmac>
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return {
        validFormat: false,
        signatureVerified: false,
        isSignedToken: true,
        ticketId: '',
        reason: 'Malformed cryptographic QR token',
      };
    }

    const [encodedPayload, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', RUNTIME_SECRET)
      .update(encodedPayload)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return {
        validFormat: false,
        signatureVerified: false,
        isSignedToken: true,
        ticketId: '',
        reason: 'QR cryptographic signature mismatch (possible forged ticket)',
      };
    }

    try {
      const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8'));
      if (
        typeof decoded?.t !== 'string' ||
        !ID_PATTERN.test(decoded.t) ||
        typeof decoded?.e !== 'string'
      ) {
        return {
          validFormat: false,
          signatureVerified: false,
          isSignedToken: true,
          ticketId: '',
          reason: 'QR token missing valid ticket identifier',
        };
      }

      return {
        validFormat: true,
        signatureVerified: true,
        isSignedToken: true,
        ticketId: decoded.t,
        eventId: decoded.e,
        hashPrefix: typeof decoded.h === 'string' ? decoded.h : undefined,
      };
    } catch {
      return {
        validFormat: false,
        signatureVerified: false,
        isSignedToken: true,
        ticketId: '',
        reason: 'Corrupted QR token payload',
      };
    }
  }

  // Manual ticket ID lookup fallback (validated strictly against database & blockchain)
  if (!ID_PATTERN.test(trimmed) || trimmed.length > 128) {
    return {
      validFormat: false,
      signatureVerified: false,
      isSignedToken: false,
      ticketId: '',
      reason: 'Invalid Ticket ID format',
    };
  }

  return {
    validFormat: true,
    signatureVerified: false,
    isSignedToken: false,
    ticketId: trimmed,
  };
}
