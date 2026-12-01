import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Loader2, ShieldCheck, X } from 'lucide-react';
import type { EventItem, PaymentOrderResponse, TicketRecord } from '../../shared/types';
import { formatCurrencyINR } from '../../shared/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  createPaymentOrderApi,
  verifyPaymentAndMintApi,
} from '../services/apiService';
import { executeAtomicBookingTransaction } from '../services/firestoreService';

export function BookingCheckoutModal({
  event,
  onClose,
}: {
  event: EventItem;
  onClose: () => void;
}) {
  const { firebaseUser, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const remaining = Math.max(0, event.capacity - event.ticketsSold);
  const maxAllowed = Math.min(event.maxTicketsPerUser, remaining);

  const [quantity, setQuantity] = useState(1);
  const [holderName, setHolderName] = useState(profile?.fullName || '');
  const [step, setStep] = useState<'select' | 'pay' | 'confirmed'>('select');
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [issuedTickets, setIssuedTickets] = useState<TicketRecord[]>([]);

  const totalAmount = event.ticketPrice * quantity;

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!firebaseUser) {
      navigate('/login');
      return;
    }

    if (!holderName.trim()) {
      setErrorMsg('Please enter the ticket holder name.');
      return;
    }

    if (quantity < 1 || quantity > maxAllowed) {
      setErrorMsg(`You can book between 1 and ${maxAllowed} ticket(s) for this event.`);
      return;
    }

    setLoading(true);
    try {
      const createdOrder = await createPaymentOrderApi({
        eventId: event.eventId,
        eventName: event.name,
        quantity,
        unitPrice: event.ticketPrice,
      });
      setOrder(createdOrder);
      setStep('pay');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initiate payment.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePayment = async (simulateFailure = false) => {
    if (!order || !firebaseUser) return;
    setErrorMsg('');
    setLoading(true);

    try {
      const verification = await verifyPaymentAndMintApi({
        orderId: order.orderId,
        blockchainEventId: event.blockchainEventId,
        simulateFailure,
      });

      if (!verification.verified) {
        throw new Error('Payment verification failed.');
      }

      const tickets = await executeAtomicBookingTransaction({
        eventId: event.eventId,
        userId: firebaseUser.uid,
        holderName: holderName.trim(),
        quantity,
        paymentResult: verification,
      });

      setIssuedTickets(tickets);
      setStep('confirmed');
      showToast(
        'success',
        'Booking Confirmed',
        `${tickets.length} QR ticket(s) issued and registered.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment or booking failed.';
      setErrorMsg(msg);
      showToast('error', 'Payment Not Completed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0b1122] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              {step === 'select'
                ? 'Book Event Tickets'
                : step === 'pay'
                  ? 'Payment Verification'
                  : 'Tickets Issued'}
            </h2>
            <p className="text-xs text-slate-400 truncate max-w-xs">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'select' && (
            <form onSubmit={handleProceedToPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Ticket Holder Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Enter attendee full name"
                  className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Ticket Quantity (Max {maxAllowed})
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none tabular-nums"
                  >
                    {Array.from({ length: Math.max(1, maxAllowed) }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Ticket' : 'Tickets'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Remaining Capacity
                  </label>
                  <div className="rounded-lg border border-slate-800 bg-[#070b18] px-3.5 py-2.5 text-sm text-slate-300 tabular-nums">
                    {remaining} / {event.capacity} left
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#070b18] p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Ticket Price × {quantity}</span>
                  <span className="tabular-nums">
                    {formatCurrencyINR(event.ticketPrice)} × {quantity}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2 font-semibold text-white text-base">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatCurrencyINR(totalAmount)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || remaining === 0}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                Proceed to Payment
              </button>
            </form>
          )}

          {step === 'pay' && order && (
            <div className="space-y-5">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-xs font-semibold text-amber-300">
                  {order.isDemoMode ? 'DEMO PAYMENT MODE' : 'RAZORPAY TEST MODE'}
                </p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {order.isDemoMode
                    ? 'Razorpay keys are not set in server environment. Confirming here simulates a server-verified gateway settlement and registers your QR tickets on the ledger.'
                    : 'Proceed with Razorpay Test Mode verification.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#070b18] p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Order Reference</span>
                  <span className="font-mono text-slate-200">{order.orderId}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Attendee</span>
                  <span className="text-slate-200">{holderName}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Quantity</span>
                  <span className="tabular-nums text-slate-200">{quantity}</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2 font-semibold text-white">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatCurrencyINR(order.amount)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleCompletePayment(false)}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {order.isDemoMode ? 'Confirm Demo Payment & Issue Tickets' : 'Verify & Complete Payment'}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleCompletePayment(true)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Simulate Failed Payment (Verify Zero Tickets Issued)
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Booking Confirmed
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Generated {issuedTickets.length} unique QR ticket(s) and recorded them on the blockchain ledger.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#070b18] p-4 text-left space-y-2">
                {issuedTickets.map((t) => (
                  <div
                    key={t.ticketId}
                    className="flex items-center justify-between text-xs border-b last:border-b-0 border-slate-800 pb-2 last:pb-0"
                  >
                    <span className="font-mono text-indigo-300">{t.ticketId}</span>
                    <span className="text-emerald-400 font-medium">{t.ticketStatus}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/user/tickets');
                  }}
                  className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
                >
                  View My QR Tickets
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
