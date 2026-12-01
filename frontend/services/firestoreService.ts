import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEMO_EVENTS_SEED,
  sanitizeId,
} from '../../shared/constants';
import type {
  AuditLogRecord,
  BlockchainRecord,
  BookingRecord,
  CheckInRecord,
  EventItem,
  EventStatus,
  PaymentRecord,
  ScanResultDisplay,
  TicketRecord,
  UserProfile,
  UserRole,
  VerifyPaymentResponse,
} from '../../shared/types';
import {
  markCheckInOnBlockchainApi,
  parseScanPayloadApi,
  verifyTicketOnBlockchainApi,
} from './apiService';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  fullName: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const isDefaultAdmin =
      params.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const role: UserRole = isDefaultAdmin ? 'admin' : 'customer';

    const profile: UserProfile = {
      uid: params.uid,
      fullName: (params.fullName || params.email.split('@')[0] || 'User').slice(0, 120),
      email: params.email.slice(0, 200),
      role,
      createdAt: serverTimestamp(),
    };

    await setDoc(userRef, profile);
    const createdSnap = await getDoc(userRef);
    return (createdSnap.data() as UserProfile) || profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserFullName(uid: string, fullName: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: fullName.trim().slice(0, 120),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleByAdmin(
  targetUid: string,
  newRole: UserRole,
  actorUid: string
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), { role: newRole });
    const logId = makeId('LOG');
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      action: 'USER_ROLE_UPDATED',
      actorId: actorUid,
      targetId: targetUid,
      details: `Updated user role to ${newRole}`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedDemoEventsIfEmpty(adminUid: string): Promise<number> {
  try {
    const existingSnap = await getDocs(collection(db, 'events'));
    if (!existingSnap.empty) {
      return 0;
    }

    let count = 0;
    for (const demo of DEMO_EVENTS_SEED) {
      const eventRef = doc(db, 'events', demo.eventId);
      await setDoc(eventRef, {
        ...demo,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
      });
      count++;
    }

    const logId = makeId('LOG');
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      action: 'DEMO_EVENTS_SEEDED',
      actorId: adminUid,
      targetId: 'events',
      details: `Seeded ${count} default demo events into Firestore.`,
      createdAt: serverTimestamp(),
    });
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'events');
  }
}

export function subscribePublicEvents(
  onData: (events: EventItem[]) => void
): Unsubscribe {
  const q = query(collection(db, 'events'), where('status', '!=', 'Draft'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as EventItem);
      items.sort((a, b) => a.date.localeCompare(b.date));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'events');
    }
  );
}

export function subscribeAllEventsAdmin(
  onData: (events: EventItem[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'events'),
    (snap) => {
      const items = snap.docs.map((d) => d.data() as EventItem);
      items.sort((a, b) => a.date.localeCompare(b.date));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'events');
    }
  );
}

export async function getEventById(eventId: string): Promise<EventItem | null> {
  const path = `events/${eventId}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    return snap.exists() ? (snap.data() as EventItem) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createEventRecord(
  input: Omit<EventItem, 'eventId' | 'ticketsSold' | 'createdBy' | 'createdAt'>,
  adminUid: string
): Promise<string> {
  const slug = sanitizeId(
    `evt_${input.name.toLowerCase().replace(/\s+/g, '_').slice(0, 40)}_${Date.now().toString(36)}`
  );
  const path = `events/${slug}`;
  try {
    await setDoc(doc(db, 'events', slug), {
      ...input,
      eventId: slug,
      ticketsSold: 0,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });

    const logId = makeId('LOG');
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      action: 'EVENT_CREATED',
      actorId: adminUid,
      targetId: slug,
      details: `Created event "${input.name}" with capacity ${input.capacity}.`,
      createdAt: serverTimestamp(),
    });

    return slug;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEventRecord(
  eventId: string,
  updates: Partial<EventItem>,
  adminUid: string
): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), updates);
    const logId = makeId('LOG');
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      action: 'EVENT_UPDATED',
      actorId: adminUid,
      targetId: eventId,
      details: `Updated event ${eventId} (${Object.keys(updates).join(', ')})`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEventRecord(eventId: string, adminUid: string): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId));
    const logId = makeId('LOG');
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      action: 'EVENT_DELETED',
      actorId: adminUid,
      targetId: eventId,
      details: `Deleted event ${eventId}.`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function executeAtomicBookingTransaction(params: {
  eventId: string;
  userId: string;
  holderName: string;
  quantity: number;
  paymentResult: VerifyPaymentResponse;
}): Promise<TicketRecord[]> {
  const eventPath = `events/${params.eventId}`;
  try {
    const createdTickets: TicketRecord[] = [];
    await runTransaction(db, async (tx) => {
      const eventRef = doc(db, 'events', params.eventId);
      const eventSnap = await tx.get(eventRef);
      if (!eventSnap.exists()) {
        throw new Error('Event does not exist.');
      }

      const eventData = eventSnap.data() as EventItem;
      if (eventData.status !== 'Published') {
        throw new Error(`Event is currently ${eventData.status} and cannot accept bookings.`);
      }

      const newSold = eventData.ticketsSold + params.quantity;
      if (newSold > eventData.capacity) {
        const remaining = Math.max(0, eventData.capacity - eventData.ticketsSold);
        throw new Error(
          `Not enough tickets remaining. Only ${remaining} ticket(s) left.`
        );
      }

      const nextStatus: EventStatus =
        newSold === eventData.capacity ? 'Sold Out' : 'Published';

      tx.update(eventRef, {
        ticketsSold: newSold,
        status: nextStatus,
      });

      const bookingId = params.paymentResult.bookingId;
      const bookingRef = doc(db, 'bookings', bookingId);
      tx.set(bookingRef, {
        bookingId,
        userId: params.userId,
        eventId: eventData.eventId,
        eventName: eventData.name.slice(0, 140),
        holderName: params.holderName.slice(0, 120),
        quantity: params.quantity,
        totalAmount: params.paymentResult.totalAmount,
        paymentStatus: 'Successful',
        bookingStatus: 'Confirmed',
        createdAt: serverTimestamp(),
      });

      const paymentRef = doc(db, 'payments', params.paymentResult.paymentId);
      tx.set(paymentRef, {
        paymentId: params.paymentResult.paymentId,
        bookingId,
        userId: params.userId,
        amount: params.paymentResult.totalAmount,
        provider: params.paymentResult.provider,
        paymentStatus: 'Successful',
        providerTransactionId: params.paymentResult.providerTransactionId,
        createdAt: serverTimestamp(),
      });

      for (const issued of params.paymentResult.issuedTickets) {
        const ticketObj: TicketRecord = {
          ticketId: issued.ticketId,
          bookingId,
          userId: params.userId,
          holderName: params.holderName.slice(0, 120),
          eventId: eventData.eventId,
          eventName: eventData.name.slice(0, 140),
          ticketPrice: eventData.ticketPrice,
          ticketHash: issued.ticketHash,
          qrToken: issued.qrToken,
          paymentStatus: 'Successful',
          ticketStatus: 'Valid',
          checkInStatus: 'NotCheckedIn',
          blockchainTxHash: issued.blockchainTxHash,
          blockchainMode: issued.blockchainMode,
          createdAt: serverTimestamp(),
        };

        tx.set(doc(db, 'tickets', issued.ticketId), ticketObj);
        createdTickets.push(ticketObj);

        const recId = `BCR_${issued.ticketId}`;
        tx.set(doc(db, 'blockchainRecords', recId), {
          recordId: recId,
          ticketId: issued.ticketId,
          eventId: eventData.eventId,
          userId: params.userId,
          ticketHash: issued.ticketHash,
          network: issued.network,
          contractAddress: issued.contractAddress,
          transactionHash: issued.blockchainTxHash,
          registrationStatus: issued.registrationStatus,
          verificationStatus: 'Verified',
          createdAt: serverTimestamp(),
        });
      }

      const logId = makeId('LOG');
      tx.set(doc(db, 'auditLogs', logId), {
        logId,
        action: 'BOOKING_CONFIRMED',
        actorId: params.userId,
        targetId: bookingId,
        details: `Booked ${params.quantity} ticket(s) for ${eventData.name}. Amount: INR ${params.paymentResult.totalAmount}.`,
        createdAt: serverTimestamp(),
      });
    });

    return createdTickets;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, eventPath);
  }
}

export async function executeAtomicCheckIn(params: {
  rawInput: string;
  selectedEventId?: string;
  scannerUid: string;
}): Promise<ScanResultDisplay> {
  const nowStr = new Date().toLocaleTimeString();

  // Step 1: Server-side HMAC QR payload parsing & signature verification
  const parsed = await parseScanPayloadApi({
    rawPayload: params.rawInput,
    selectedEventId: params.selectedEventId,
  });

  if (!parsed.validFormat || !parsed.ticketId) {
    const checkInId = makeId('CHK');
    await setDoc(doc(db, 'checkIns', checkInId), {
      checkInId,
      ticketId: 'UNKNOWN',
      eventId: params.selectedEventId || 'ANY',
      holderName: 'Unknown',
      scannedBy: params.scannerUid,
      status: 'INVALID',
      scanTime: serverTimestamp(),
      reason: (parsed.reason || 'Malformed or forged QR payload').slice(0, 240),
    });

    return {
      verdict: 'INVALID',
      ticketId: 'UNKNOWN',
      reason: parsed.reason || 'Malformed or forged QR payload',
      scannedAt: nowStr,
    };
  }

  const ticketId = parsed.ticketId;

  // Step 2: Atomic Firestore Transaction to prevent duplicate check-in race conditions
  try {
    const outcome = await runTransaction(db, async (tx) => {
      const ticketRef = doc(db, 'tickets', ticketId);
      const ticketSnap = await tx.get(ticketRef);

      if (!ticketSnap.exists()) {
        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: params.selectedEventId || 'ANY',
          holderName: 'Unknown',
          scannedBy: params.scannerUid,
          status: 'INVALID',
          scanTime: serverTimestamp(),
          reason: 'Ticket does not exist in database',
        });

        return {
          verdict: 'INVALID' as const,
          ticketId,
          reason: 'Ticket does not exist',
          scannedAt: nowStr,
        };
      }

      const ticket = ticketSnap.data() as TicketRecord;

      // Check event filter mismatch
      if (params.selectedEventId && ticket.eventId !== params.selectedEventId) {
        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: ticket.eventId,
          holderName: ticket.holderName,
          scannedBy: params.scannerUid,
          status: 'INVALID',
          scanTime: serverTimestamp(),
          reason: 'Ticket belongs to a different event',
        });

        return {
          verdict: 'INVALID' as const,
          ticketId,
          holderName: ticket.holderName,
          eventName: ticket.eventName,
          eventId: ticket.eventId,
          reason: 'Ticket belongs to a different event',
          scannedAt: nowStr,
        };
      }

      // Check payment status
      if (ticket.paymentStatus !== 'Successful') {
        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: ticket.eventId,
          holderName: ticket.holderName,
          scannedBy: params.scannerUid,
          status: 'INVALID',
          scanTime: serverTimestamp(),
          reason: 'Payment not verified',
        });

        return {
          verdict: 'INVALID' as const,
          ticketId,
          holderName: ticket.holderName,
          eventName: ticket.eventName,
          eventId: ticket.eventId,
          reason: 'Payment not verified',
          scannedAt: nowStr,
        };
      }

      // Check cancellation / refund
      if (ticket.ticketStatus === 'Cancelled' || ticket.ticketStatus === 'Refunded') {
        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: ticket.eventId,
          holderName: ticket.holderName,
          scannedBy: params.scannerUid,
          status: 'INVALID',
          scanTime: serverTimestamp(),
          reason: `Ticket is ${ticket.ticketStatus}`,
        });

        return {
          verdict: 'INVALID' as const,
          ticketId,
          holderName: ticket.holderName,
          eventName: ticket.eventName,
          eventId: ticket.eventId,
          reason: `Ticket ${ticket.ticketStatus.toLowerCase()}`,
          scannedAt: nowStr,
        };
      }

      // Check duplicate check-in
      if (ticket.ticketStatus === 'Used' || ticket.checkInStatus === 'CheckedIn') {
        const firstTime = ticket.checkedInAt?.toDate
          ? ticket.checkedInAt.toDate().toLocaleString()
          : 'Earlier today';

        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: ticket.eventId,
          holderName: ticket.holderName,
          scannedBy: params.scannerUid,
          status: 'DUPLICATE',
          scanTime: serverTimestamp(),
          reason: `Duplicate scan rejected. First check-in: ${firstTime}`,
        });

        const logId = makeId('LOG');
        tx.set(doc(db, 'auditLogs', logId), {
          logId,
          action: 'DUPLICATE_SCAN_BLOCKED',
          actorId: params.scannerUid,
          targetId: ticketId,
          details: `Rejected duplicate scan for ${ticket.holderName} (${ticket.eventName}).`,
          createdAt: serverTimestamp(),
        });

        return {
          verdict: 'DUPLICATE' as const,
          ticketId,
          holderName: ticket.holderName,
          eventName: ticket.eventName,
          eventId: ticket.eventId,
          paymentStatus: 'PAID',
          firstCheckInAt: firstTime,
          reason: 'Ticket has already been used',
          scannedAt: nowStr,
        };
      }

      // Verify QR hash prefix if it was a signed token
      if (parsed.hashPrefix && !ticket.ticketHash.startsWith(parsed.hashPrefix)) {
        const chkId = makeId('CHK');
        tx.set(doc(db, 'checkIns', chkId), {
          checkInId: chkId,
          ticketId,
          eventId: ticket.eventId,
          holderName: ticket.holderName,
          scannedBy: params.scannerUid,
          status: 'INVALID',
          scanTime: serverTimestamp(),
          reason: 'Cryptographic hash mismatch',
        });

        return {
          verdict: 'INVALID' as const,
          ticketId,
          reason: 'Blockchain verification failed (hash mismatch)',
          scannedAt: nowStr,
        };
      }

      // Atomic check-in commit!
      tx.update(ticketRef, {
        ticketStatus: 'Used',
        checkInStatus: 'CheckedIn',
        checkedInAt: serverTimestamp(),
      });

      const recRef = doc(db, 'blockchainRecords', `BCR_${ticketId}`);
      tx.update(recRef, {
        verificationStatus: 'CheckedIn',
      });

      const chkId = makeId('CHK');
      tx.set(doc(db, 'checkIns', chkId), {
        checkInId: chkId,
        ticketId,
        eventId: ticket.eventId,
        holderName: ticket.holderName,
        scannedBy: params.scannerUid,
        status: 'VALID',
        scanTime: serverTimestamp(),
        reason: 'Entry approved & marked USED atomically',
      });

      const logId = makeId('LOG');
      tx.set(doc(db, 'auditLogs', logId), {
        logId,
        action: 'TICKET_CHECKED_IN',
        actorId: params.scannerUid,
        targetId: ticketId,
        details: `Approved entry for ${ticket.holderName} at ${ticket.eventName}.`,
        createdAt: serverTimestamp(),
      });

      return {
        verdict: 'VALID' as const,
        ticketId,
        holderName: ticket.holderName,
        eventName: ticket.eventName,
        eventId: ticket.eventId,
        paymentStatus: 'PAID',
        reason: 'Entry approved',
        blockchainVerified: true,
        blockchainMode: ticket.blockchainMode,
        ticketHash: ticket.ticketHash,
        scannedAt: nowStr,
      };
    });

    // Step 3: Notify blockchain contract asynchronously when VALID
    if (outcome.verdict === 'VALID' && 'ticketHash' in outcome && outcome.ticketHash) {
      await verifyTicketOnBlockchainApi({
        ticketId: outcome.ticketId,
        ticketHash: outcome.ticketHash,
      }).catch(() => null);
      await markCheckInOnBlockchainApi({
        ticketId: outcome.ticketId,
        ticketHash: outcome.ticketHash,
      }).catch(() => null);
    }

    return outcome;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tickets/${ticketId}`);
  }
}

export async function cancelTicketByAdmin(
  ticket: TicketRecord,
  actorUid: string
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const ticketRef = doc(db, 'tickets', ticket.ticketId);
      const tSnap = await tx.get(ticketRef);
      if (!tSnap.exists()) throw new Error('Ticket not found');
      const current = tSnap.data() as TicketRecord;
      if (current.ticketStatus === 'Used') {
        throw new Error('Cannot cancel an already used ticket.');
      }

      tx.update(ticketRef, { ticketStatus: 'Cancelled' });
      tx.update(doc(db, 'blockchainRecords', `BCR_${ticket.ticketId}`), {
        verificationStatus: 'Revoked',
      });

      const logId = makeId('LOG');
      tx.set(doc(db, 'auditLogs', logId), {
        logId,
        action: 'TICKET_CANCELLED',
        actorId: actorUid,
        targetId: ticket.ticketId,
        details: `Cancelled ticket ${ticket.ticketId} for ${ticket.holderName}.`,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `tickets/${ticket.ticketId}`);
  }
}

// Subscriptions for User, Staff, and Admin
export function subscribeUserBookings(
  uid: string,
  onData: (items: BookingRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'bookings'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as BookingRecord));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
  );
}

export function subscribeUserTickets(
  uid: string,
  onData: (items: TicketRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'tickets'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as TicketRecord));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'tickets')
  );
}

export function subscribeUserPayments(
  uid: string,
  onData: (items: PaymentRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'payments'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as PaymentRecord));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
  );
}

export function subscribeStaffCheckIns(
  uid: string,
  onData: (items: CheckInRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'checkIns'), where('scannedBy', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as CheckInRecord);
      rows.sort((a, b) => {
        const ta = a.scanTime?.toMillis ? a.scanTime.toMillis() : 0;
        const tb = b.scanTime?.toMillis ? b.scanTime.toMillis() : 0;
        return tb - ta;
      });
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'checkIns')
  );
}

// Admin global subscriptions
export function subscribeAllCollection<T>(
  colName: string,
  onData: (items: T[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, colName),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as T));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, colName)
  );
}

export async function getTicketById(ticketId: string): Promise<TicketRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'tickets', ticketId));
    return snap.exists() ? (snap.data() as TicketRecord) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `tickets/${ticketId}`);
  }
}

export async function getBlockchainRecordByTicketId(
  ticketId: string
): Promise<BlockchainRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'blockchainRecords', `BCR_${ticketId}`));
    return snap.exists() ? (snap.data() as BlockchainRecord) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `blockchainRecords/BCR_${ticketId}`);
  }
}

export type { AuditLogRecord };
