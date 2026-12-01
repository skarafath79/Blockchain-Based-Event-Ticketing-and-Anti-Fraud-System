import { auth } from './firebase';
import type {
  BlockchainSystemStatus,
  PaymentOrderResponse,
  VerifyPaymentResponse,
} from '../../shared/types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export async function fetchBlockchainStatus(): Promise<BlockchainSystemStatus> {
  return apiRequest<BlockchainSystemStatus>('/api/blockchain/status');
}

export async function fetchPaymentConfig(): Promise<{
  razorpayConfigured: boolean;
  mode: string;
}> {
  return apiRequest('/api/payments/config');
}

export async function createPaymentOrderApi(params: {
  eventId: string;
  eventName: string;
  quantity: number;
  unitPrice: number;
}): Promise<PaymentOrderResponse> {
  return apiRequest<PaymentOrderResponse>('/api/payments/create-order', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function verifyPaymentAndMintApi(params: {
  orderId: string;
  blockchainEventId?: number;
  simulateFailure?: boolean;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}): Promise<VerifyPaymentResponse> {
  return apiRequest<VerifyPaymentResponse>('/api/payments/verify', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function parseScanPayloadApi(params: {
  rawPayload: string;
  selectedEventId?: string;
}): Promise<{
  validFormat: boolean;
  signatureVerified: boolean;
  isSignedToken?: boolean;
  ticketId: string;
  eventId?: string;
  hashPrefix?: string;
  eventMismatch?: boolean;
  reason?: string;
}> {
  return apiRequest('/api/scanner/parse', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function verifyTicketOnBlockchainApi(params: {
  ticketId: string;
  ticketHash: string;
}): Promise<{
  verified: boolean;
  mode: 'HARDHAT_LOCAL' | 'SIMULATED';
  onChainExists: boolean;
  isValid: boolean;
  isUsed: boolean;
  hashMatches: boolean;
  network: string;
  contractAddress: string;
}> {
  return apiRequest('/api/blockchain/verify-ticket', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function markCheckInOnBlockchainApi(params: {
  ticketId: string;
  ticketHash: string;
}): Promise<{ ok: boolean; mode: string; txHash: string }> {
  return apiRequest('/api/scanner/blockchain', {
    method: 'POST',
    body: JSON.stringify({ ...params, action: 'checkin' }),
  });
}

export async function registerEventOnBlockchainApi(params: {
  name: string;
  capacity: number;
  ticketPrice: number;
}): Promise<{
  mode: 'HARDHAT_LOCAL' | 'SIMULATED';
  blockchainEventId: number;
  txHash: string;
}> {
  return apiRequest('/api/blockchain/register-event', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
