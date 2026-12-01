import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  QrCode,
  Search,
  StopCircle,
  XCircle,
} from 'lucide-react';
import type { EventItem, ScanResultDisplay } from '../../shared/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { executeAtomicCheckIn } from '../services/firestoreService';

export function QrScannerWidget({
  events,
  selectedEventId,
  onEventChange,
}: {
  events: EventItem[];
  selectedEventId: string;
  onEventChange?: (eventId: string) => void;
}) {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [scanResult, setScanResult] = useState<ScanResultDisplay | null>(null);
  const [autoResetEnabled, setAutoResetEnabled] = useState(true);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          const mapped = devices.map((d, idx) => ({
            id: d.id,
            label: d.label || `Camera ${idx + 1}`,
          }));
          setCameras(mapped);
          setSelectedCameraId(mapped[0].id);
        }
      })
      .catch(() => {
        // Camera permission not yet granted; user can still click Start Scanner or use Manual Ticket ID
      });

    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(() => null);
      }
    };
  }, []);

  const handleVerifyToken = async (rawPayload: string) => {
    if (!firebaseUser || processing) return;
    const trimmed = rawPayload.trim();
    if (!trimmed) return;

    setProcessing(true);
    try {
      const result = await executeAtomicCheckIn({
        rawInput: trimmed,
        selectedEventId: selectedEventId || undefined,
        scannerUid: firebaseUser.uid,
      });

      setScanResult(result);

      if (result.verdict === 'VALID') {
        showToast('success', 'VALID TICKET', `Entry approved for ${result.holderName}`);
      } else if (result.verdict === 'DUPLICATE') {
        showToast('warning', 'TICKET ALREADY USED', `Duplicate scan rejected for ${result.holderName}`);
      } else {
        showToast('error', 'INVALID TICKET', result.reason);
      }

      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (autoResetEnabled) {
        resetTimerRef.current = setTimeout(() => {
          setScanResult(null);
        }, 6500);
      }
    } catch (err) {
      showToast(
        'error',
        'Scanner Verification Error',
        err instanceof Error ? err.message : 'Unable to verify ticket'
      );
    } finally {
      setProcessing(false);
    }
  };

  const startScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      const qrInstance = new Html5Qrcode('blockticket-qr-reader');
      scannerRef.current = qrInstance;

      const cameraConfig = selectedCameraId
        ? { deviceId: { exact: selectedCameraId } }
        : { facingMode: 'environment' };

      await qrInstance.start(
        cameraConfig,
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScannedRef.current.text &&
            now - lastScannedRef.current.time < 3000
          ) {
            return;
          }
          lastScannedRef.current = { text: decodedText, time: now };
          handleVerifyToken(decodedText);
        },
        () => {
          // Ignore frame decode misses
        }
      );
      setScanning(true);
    } catch (err) {
      showToast(
        'error',
        'Camera Unavailable',
        err instanceof Error
          ? err.message
          : 'Please allow camera access or enter Ticket ID manually.'
      );
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop().catch(() => null);
    }
    setScanning(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleVerifyToken(manualInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Camera & Controls Card */}
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Gate QR Code Scanner
              </h2>
              <p className="text-xs text-slate-400">
                Scan attendee QR passes or verify a Ticket ID manually.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoResetEnabled}
                onChange={(e) => setAutoResetEnabled(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-600"
              />
              Auto-clear result (6.5s)
            </label>
          </div>

          {onEventChange && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Gate Event Filter
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => onEventChange(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Published Events</option>
                {events.map((ev) => (
                  <option key={ev.eventId} value={ev.eventId}>
                    {ev.name} ({ev.date})
                  </option>
                ))}
              </select>
            </div>
          )}

          {cameras.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Camera Device
              </label>
              <select
                value={selectedCameraId}
                onChange={(e) => setSelectedCameraId(e.target.value)}
                disabled={scanning}
                className="w-full rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-60"
              >
                {cameras.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#060914] min-h-[260px] flex flex-col items-center justify-center relative">
            <div id="blockticket-qr-reader" className="w-full" />
            {!scanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                <QrCode className="h-12 w-12 text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-300">Camera scanner is idle</p>
                <p className="mt-1 text-xs text-slate-500">
                  Click Start Scanner to activate camera, or enter a Ticket ID below.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {!scanning ? (
              <button
                type="button"
                onClick={startScanner}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors"
              >
                <Camera className="h-4 w-4" />
                Start Scanner
              </button>
            ) : (
              <button
                type="button"
                onClick={stopScanner}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-500 transition-colors"
              >
                <StopCircle className="h-4 w-4" />
                Stop Scanner
              </button>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="pt-4 border-t border-slate-800/80">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Manual Ticket ID or Signed QR Token Verification
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. TKT-A1B2C3D4E5"
                className="flex-1 rounded-lg border border-slate-700 bg-[#070b18] px-3.5 py-2.5 text-sm font-mono text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={processing || !manualInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Verify Ticket
              </button>
            </div>
          </form>
        </div>

        {/* Verification Verdict Screen */}
        <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-6 min-h-[420px] flex flex-col justify-between">
          {!scanResult ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 mb-4">
                <QrCode className="h-7 w-7" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Ready for Gate Verification
              </h3>
              <p className="mt-2 max-w-sm text-sm text-slate-400 leading-relaxed">
                Each scan verifies the HMAC signature, payment status, blockchain record, and atomically locks the ticket against duplicate entry.
              </p>
            </div>
          ) : scanResult.verdict === 'VALID' ? (
            <div className="flex-1 flex flex-col justify-between rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-6">
              <div>
                <div className="flex items-center gap-3 text-emerald-400">
                  <CheckCircle2 className="h-9 w-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-emerald-300">
                      ✓ VALID TICKET
                    </h3>
                    <p className="text-xs text-emerald-200/80">
                      One-time entry verified &amp; marked USED
                    </p>
                  </div>
                </div>

                <dl className="mt-6 space-y-3 text-sm border-t border-emerald-500/20 pt-5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-emerald-200/70">Ticket Holder</dt>
                    <dd className="font-semibold text-white">{scanResult.holderName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-emerald-200/70">Event</dt>
                    <dd className="font-medium text-white text-right">{scanResult.eventName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-emerald-200/70">Ticket ID</dt>
                    <dd className="font-mono text-emerald-200">{scanResult.ticketId}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-emerald-200/70">Payment</dt>
                    <dd className="font-semibold text-emerald-300">PAID</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-emerald-200/70">Entry Status</dt>
                    <dd className="font-bold text-emerald-300">ENTRY APPROVED</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => setScanResult(null)}
                className="mt-6 w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Scan Next Ticket
              </button>
            </div>
          ) : scanResult.verdict === 'DUPLICATE' ? (
            <div className="flex-1 flex flex-col justify-between rounded-xl border border-amber-500/50 bg-amber-950/40 p-6">
              <div>
                <div className="flex items-center gap-3 text-amber-400">
                  <AlertTriangle className="h-9 w-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-amber-300">
                      ⚠ TICKET ALREADY USED
                    </h3>
                    <p className="text-xs text-amber-200/80">
                      Duplicate entry attempt blocked and logged
                    </p>
                  </div>
                </div>

                <dl className="mt-6 space-y-3 text-sm border-t border-amber-500/20 pt-5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-amber-200/70">Ticket Holder</dt>
                    <dd className="font-semibold text-white">{scanResult.holderName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-amber-200/70">Ticket ID</dt>
                    <dd className="font-mono text-amber-200">{scanResult.ticketId}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-amber-200/70">First Check-in</dt>
                    <dd className="font-medium text-white tabular-nums">
                      {scanResult.firstCheckInAt}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-amber-200/70">Current Scan</dt>
                    <dd className="font-bold text-rose-400">REJECTED</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => setScanResult(null)}
                className="mt-6 w-full rounded-lg bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-500 transition-colors"
              >
                Dismiss &amp; Scan Next
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between rounded-xl border border-rose-500/50 bg-rose-950/40 p-6">
              <div>
                <div className="flex items-center gap-3 text-rose-400">
                  <XCircle className="h-9 w-9 shrink-0" />
                  <div>
                    <h3 className="font-display text-xl font-bold text-rose-300">
                      ✕ INVALID OR FRAUDULENT TICKET
                    </h3>
                    <p className="text-xs text-rose-200/80">Entry denied</p>
                  </div>
                </div>

                <dl className="mt-6 space-y-3 text-sm border-t border-rose-500/20 pt-5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-rose-200/70">Ticket ID</dt>
                    <dd className="font-mono text-rose-200">{scanResult.ticketId || 'N/A'}</dd>
                  </div>
                  {scanResult.holderName && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-rose-200/70">Ticket Holder</dt>
                      <dd className="font-semibold text-white">{scanResult.holderName}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-rose-200/70">Reason</dt>
                    <dd className="font-semibold text-rose-200 text-right">{scanResult.reason}</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => setScanResult(null)}
                className="mt-6 w-full rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition-colors"
              >
                Clear &amp; Scan Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
