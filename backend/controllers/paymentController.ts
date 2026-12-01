import type { Request, Response } from 'express';
import { createPaymentOrder, hasRazorpayCredentials, verifyAndConsumeOrder } from '../services/paymentService';
import {
  computeTicketHash,
  generateBookingId,
  generatePaymentId,
  generateTicketId,
  signQrToken,
} from '../services/cryptoService';
import { registerTicketOnBlockchain } from '../services/blockchainService';
import { ID_PATTERN } from '../../shared/constants';
import type { IssuedTicketPayload } from '../../shared/types';

export async function handlePaymentConfig(_req: Request, res: Response): Promise<void> {
  res.json({
    razorpayConfigured: hasRazorpayCredentials(),
    mode: hasRazorpayCredentials() ? 'Razorpay Test Mode' : 'DEMO PAYMENT Mode',
  });
}

export async function handleCreateOrder(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.uid;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { eventId, eventName, quantity, unitPrice } = req.body ?? {};

    if (
      typeof eventId !== 'string' ||
      !ID_PATTERN.test(eventId) ||
      typeof eventName !== 'string' ||
      eventName.trim().length < 2 ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50 ||
      typeof unitPrice !== 'number' ||
      unitPrice < 0
    ) {
      res.status(400).json({ error: 'Invalid booking order parameters.' });
      return;
    }

    const order = await createPaymentOrder({
      userId,
      eventId,
      eventName: eventName.trim().slice(0, 140),
      quantity,
      unitPrice,
    });

    res.json(order);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create payment order.',
    });
  }
}

export async function handleVerifyPayment(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.uid;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const {
      orderId,
      blockchainEventId,
      simulateFailure,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body ?? {};

    if (typeof orderId !== 'string' || orderId.trim().length < 4) {
      res.status(400).json({ error: 'Missing payment orderId.' });
      return;
    }

    const verification = verifyAndConsumeOrder({
      orderId: orderId.trim(),
      userId,
      simulateFailure: Boolean(simulateFailure),
      razorpayPaymentId: typeof razorpayPaymentId === 'string' ? razorpayPaymentId : undefined,
      razorpaySignature: typeof razorpaySignature === 'string' ? razorpaySignature : undefined,
    });

    if (!verification.ok || !verification.order || !verification.providerTransactionId) {
      res.status(402).json({
        verified: false,
        error: verification.error || 'Payment verification failed.',
      });
      return;
    }

    const order = verification.order;
    const bookingId = generateBookingId();
    const paymentId = generatePaymentId();
    const issuedAt = Date.now();
    const issuedTickets: IssuedTicketPayload[] = [];

    for (let i = 0; i < order.quantity; i++) {
      const ticketId = generateTicketId();
      const ticketHash = computeTicketHash({
        ticketId,
        eventId: order.eventId,
        bookingId,
        userId,
        issuedAt: issuedAt + i,
      });
      const qrToken = signQrToken({
        ticketId,
        eventId: order.eventId,
        ticketHash,
      });

      const chainRes = await registerTicketOnBlockchain({
        ticketId,
        eventId: order.eventId,
        blockchainEventId: typeof blockchainEventId === 'number' ? blockchainEventId : 1,
        ticketHash,
      });

      issuedTickets.push({
        ticketId,
        ticketHash,
        qrToken,
        blockchainTxHash: chainRes.txHash,
        blockchainMode: chainRes.mode,
        network: chainRes.network,
        contractAddress: chainRes.contractAddress,
        registrationStatus: chainRes.registrationStatus,
      });
    }

    res.json({
      verified: true,
      bookingId,
      paymentId,
      providerTransactionId: verification.providerTransactionId,
      provider: order.provider,
      totalAmount: order.totalAmount,
      issuedTickets,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Payment verification error.',
    });
  }
}
