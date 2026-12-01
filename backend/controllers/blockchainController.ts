import type { Request, Response } from 'express';
import {
  createEventOnBlockchain,
  getBlockchainStatus,
  verifyTicketOnBlockchain,
} from '../services/blockchainService';
import { ID_PATTERN } from '../../shared/constants';

export async function handleGetBlockchainStatus(_req: Request, res: Response): Promise<void> {
  try {
    const status = await getBlockchainStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to read blockchain status.',
    });
  }
}

export async function handleVerifyTicketOnChain(req: Request, res: Response): Promise<void> {
  try {
    const { ticketId, ticketHash } = req.body ?? {};
    if (
      typeof ticketId !== 'string' ||
      !ID_PATTERN.test(ticketId) ||
      typeof ticketHash !== 'string' ||
      ticketHash.length < 10
    ) {
      res.status(400).json({ error: 'Valid ticketId and ticketHash required.' });
      return;
    }

    const result = await verifyTicketOnBlockchain({ ticketId, ticketHash });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Blockchain verification error.',
    });
  }
}

export async function handleRegisterEventOnChain(req: Request, res: Response): Promise<void> {
  try {
    const { name, capacity, ticketPrice } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof capacity !== 'number' ||
      capacity < 1 ||
      typeof ticketPrice !== 'number' ||
      ticketPrice < 0
    ) {
      res.status(400).json({ error: 'Invalid event parameters for blockchain registration.' });
      return;
    }

    const result = await createEventOnBlockchain({
      name: name.trim(),
      capacity,
      ticketPrice,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Event blockchain registration failed.',
    });
  }
}
