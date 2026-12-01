import type { Request, Response } from 'express';
import { verifyQrPayload } from '../services/cryptoService';
import { markCheckedInOnBlockchain, verifyTicketOnBlockchain } from '../services/blockchainService';
import { ID_PATTERN } from '../../shared/constants';

export async function handleVerifyScanPayload(req: Request, res: Response): Promise<void> {
  try {
    const { rawPayload, selectedEventId } = req.body ?? {};
    if (typeof rawPayload !== 'string' || !rawPayload.trim()) {
      res.status(400).json({
        validFormat: false,
        error: 'Scan payload is required.',
      });
      return;
    }

    const parsed = verifyQrPayload(rawPayload);
    if (!parsed.validFormat || !parsed.ticketId) {
      res.json({
        validFormat: false,
        signatureVerified: false,
        ticketId: '',
        reason: parsed.reason || 'Invalid QR or Ticket ID',
      });
      return;
    }

    if (
      selectedEventId &&
      typeof selectedEventId === 'string' &&
      parsed.eventId &&
      parsed.eventId !== selectedEventId
    ) {
      res.json({
        validFormat: true,
        signatureVerified: parsed.signatureVerified,
        ticketId: parsed.ticketId,
        eventId: parsed.eventId,
        eventMismatch: true,
        reason: 'Ticket belongs to a different event than selected at this gate.',
      });
      return;
    }

    res.json({
      validFormat: true,
      signatureVerified: parsed.signatureVerified,
      isSignedToken: parsed.isSignedToken,
      ticketId: parsed.ticketId,
      eventId: parsed.eventId,
      hashPrefix: parsed.hashPrefix,
      eventMismatch: false,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to parse QR payload.',
    });
  }
}

export async function handleBlockchainVerifyAndCheckIn(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { ticketId, ticketHash, action } = req.body ?? {};
    if (
      typeof ticketId !== 'string' ||
      !ID_PATTERN.test(ticketId) ||
      typeof ticketHash !== 'string' ||
      ticketHash.length < 10
    ) {
      res.status(400).json({ error: 'Invalid ticketId or ticketHash.' });
      return;
    }

    if (action === 'checkin') {
      const checkIn = await markCheckedInOnBlockchain(ticketId);
      res.json({
        ok: true,
        mode: checkIn.mode,
        txHash: checkIn.txHash,
      });
      return;
    }

    const verification = await verifyTicketOnBlockchain({ ticketId, ticketHash });
    res.json(verification);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Blockchain verification failed.',
    });
  }
}
