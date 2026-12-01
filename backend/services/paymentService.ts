import crypto from 'crypto';
import type { PaymentOrderResponse } from '../../shared/types';

interface PendingOrder {
  orderId: string;
  userId: string;
  eventId: string;
  eventName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  provider: 'Razorpay' | 'DemoPayment';
  consumed: boolean;
  createdAt: number;
}

const pendingOrders = new Map<string, PendingOrder>();

export function hasRazorpayCredentials(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_ID.trim().length > 4 &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_KEY_SECRET.trim().length > 4
  );
}

export async function createPaymentOrder(params: {
  userId: string;
  eventId: string;
  eventName: string;
  quantity: number;
  unitPrice: number;
}): Promise<PaymentOrderResponse> {
  const totalAmount = Math.round(params.unitPrice * params.quantity);

  if (hasRazorpayCredentials()) {
    const keyId = process.env.RAZORPAY_KEY_ID!.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.max(totalAmount * 100, 100), // paise
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
        notes: {
          eventId: params.eventId,
          userId: params.userId,
          quantity: String(params.quantity),
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Razorpay order creation failed: ${text}`);
    }

    const rzpOrder = (await response.json()) as { id: string };
    pendingOrders.set(rzpOrder.id, {
      orderId: rzpOrder.id,
      userId: params.userId,
      eventId: params.eventId,
      eventName: params.eventName,
      quantity: params.quantity,
      unitPrice: params.unitPrice,
      totalAmount,
      provider: 'Razorpay',
      consumed: false,
      createdAt: Date.now(),
    });

    return {
      orderId: rzpOrder.id,
      amount: totalAmount,
      currency: 'INR',
      provider: 'Razorpay',
      razorpayKeyId: keyId,
      isDemoMode: false,
    };
  }

  // Demo Payment Mode (clearly labeled as DEMO PAYMENT)
  const orderId = `DEMO_ORD_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  pendingOrders.set(orderId, {
    orderId,
    userId: params.userId,
    eventId: params.eventId,
    eventName: params.eventName,
    quantity: params.quantity,
    unitPrice: params.unitPrice,
    totalAmount,
    provider: 'DemoPayment',
    consumed: false,
    createdAt: Date.now(),
  });

  return {
    orderId,
    amount: totalAmount,
    currency: 'INR',
    provider: 'DemoPayment',
    isDemoMode: true,
  };
}

export function verifyAndConsumeOrder(params: {
  orderId: string;
  userId: string;
  simulateFailure?: boolean;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}): {
  ok: boolean;
  order?: PendingOrder;
  providerTransactionId?: string;
  error?: string;
} {
  const order = pendingOrders.get(params.orderId);
  if (!order) {
    return { ok: false, error: 'Payment order not found or expired.' };
  }

  if (order.userId !== params.userId) {
    return { ok: false, error: 'Order ownership mismatch.' };
  }

  if (order.consumed) {
    return { ok: false, error: 'Duplicate payment submission blocked. Order already processed.' };
  }

  // Expire orders older than 30 minutes
  if (Date.now() - order.createdAt > 30 * 60 * 1000) {
    pendingOrders.delete(params.orderId);
    return { ok: false, error: 'Payment session expired. Please initiate a new booking.' };
  }

  if (params.simulateFailure) {
    return { ok: false, error: 'Payment declined during verification.' };
  }

  if (order.provider === 'Razorpay') {
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    if (!params.razorpayPaymentId || !params.razorpaySignature) {
      return { ok: false, error: 'Missing Razorpay payment signature.' };
    }
    const generated = crypto
      .createHmac('sha256', keySecret)
      .update(`${params.orderId}|${params.razorpayPaymentId}`)
      .digest('hex');

    const a = Buffer.from(generated, 'utf-8');
    const b = Buffer.from(params.razorpaySignature, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, error: 'Razorpay signature verification failed.' };
    }

    order.consumed = true;
    return {
      ok: true,
      order,
      providerTransactionId: params.razorpayPaymentId,
    };
  }

  // Demo Payment verification
  order.consumed = true;
  const demoTxId = `DEMO_PAY_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  return {
    ok: true,
    order,
    providerTransactionId: demoTxId,
  };
}
