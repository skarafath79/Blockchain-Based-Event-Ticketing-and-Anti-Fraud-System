import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { CheckCircle2, Download, ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { EventItem, TicketRecord } from '../../shared/types';
import { formatCurrencyINR } from '../../shared/constants';
import { verifyTicketOnBlockchainApi } from '../services/apiService';
import { useToast } from '../context/ToastContext';

export function TicketCard({
  ticket,
  event,
  compact = false,
}: {
  ticket: TicketRecord;
  event?: EventItem;
  compact?: boolean;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [verifying, setVerifying] = useState(false);
  const [chainVerified, setChainVerified] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(ticket.qrToken, {
      width: 240,
      margin: 2,
      color: {
        dark: '#060914',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [ticket.qrToken]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${ticket.ticketId}_QR.png`;
    link.click();
    showToast('success', 'QR Code Downloaded', `Saved ${ticket.ticketId}_QR.png`);
  };

  const handleDownloadTicketPass = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#070b19';
    ctx.fillRect(0, 0, 900, 460);

    // Subtle border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 868, 428);

    // Brand header
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BLOCKTICKET DIGITAL PASS', 48, 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(ticket.eventName.slice(0, 36), 48, 120);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText(`Ticket Holder: ${ticket.holderName}`, 48, 175);
    ctx.fillText(`Ticket ID: ${ticket.ticketId}`, 48, 212);
    ctx.fillText(
      `Venue: ${event ? `${event.venue}, ${event.city}` : 'Registered Event Venue'}`,
      48,
      249
    );
    ctx.fillText(
      `Date & Time: ${event ? `${event.date} · ${event.startTime}` : 'Confirmed Schedule'}`,
      48,
      286
    );
    ctx.fillText(
      `Verification: ${ticket.blockchainMode === 'HARDHAT_LOCAL' ? 'Hardhat Ethereum On-Chain' : 'Simulated Cryptographic Ledger'}`,
      48,
      323
    );

    ctx.fillStyle = '#64748b';
    ctx.font = '14px monospace';
    ctx.fillText(`TX: ${ticket.blockchainTxHash.slice(0, 46)}...`, 48, 375);
    ctx.fillText(`Status: ${ticket.ticketStatus.toUpperCase()} · Payment: ${ticket.paymentStatus.toUpperCase()}`, 48, 405);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(610, 85, 240, 240);
      ctx.drawImage(qrImg, 620, 95, 220, 220);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px monospace';
      ctx.fillText('SCAN AT GATE', 675, 355);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `${ticket.ticketId}_Pass.png`;
      link.click();
      showToast('success', 'Digital Ticket Downloaded', `Saved ${ticket.ticketId}_Pass.png`);
    };
    qrImg.src = qrDataUrl;
  };

  const handleVerifyOnBlockchain = async () => {
    setVerifying(true);
    try {
      const res = await verifyTicketOnBlockchainApi({
        ticketId: ticket.ticketId,
        ticketHash: ticket.ticketHash,
      });
      const label =
        res.mode === 'HARDHAT_LOCAL'
          ? `On-Chain Verified (${res.isUsed ? 'Checked In' : 'Valid'})`
          : `Simulated Ledger Verified (${res.hashMatches ? 'Hash Match' : 'Mismatch'})`;
      setChainVerified(label);
      showToast('success', 'Blockchain Verification', label);
    } catch (err) {
      showToast(
        'error',
        'Verification Failed',
        err instanceof Error ? err.message : 'Unable to verify'
      );
    } finally {
      setVerifying(false);
    }
  };

  const statusColor =
    ticket.ticketStatus === 'Valid'
      ? 'text-emerald-400'
      : ticket.ticketStatus === 'Used'
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1122] overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_220px]">
        <div className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-indigo-300">{ticket.ticketId}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${statusColor}`}>{ticket.ticketStatus}</span>
              <span aria-hidden="true">·</span>
              <span>
                {ticket.blockchainMode === 'HARDHAT_LOCAL'
                  ? 'Hardhat Blockchain'
                  : 'Simulated Ledger'}
              </span>
            </div>

            <h3 className="mt-2 font-display text-xl font-semibold text-white">
              {ticket.eventName}
            </h3>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Ticket Holder</dt>
                <dd className="mt-0.5 font-medium text-slate-100">{ticket.holderName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Price Paid</dt>
                <dd className="mt-0.5 font-medium text-slate-100 tabular-nums">
                  {formatCurrencyINR(ticket.ticketPrice)} · {ticket.paymentStatus}
                </dd>
              </div>
              {event && (
                <>
                  <div>
                    <dt className="text-xs text-slate-400">Date & Time</dt>
                    <dd className="mt-0.5 text-slate-200 tabular-nums">
                      {event.date} · {event.startTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Venue</dt>
                    <dd className="mt-0.5 text-slate-200 truncate">
                      {event.venue}, {event.city}
                    </dd>
                  </div>
                </>
              )}
            </dl>

            <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex flex-wrap items-center gap-2">
              {ticket.blockchainMode === 'HARDHAT_LOCAL' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
              )}
              <span className="font-mono truncate max-w-xs sm:max-w-md">
                TX: {ticket.blockchainTxHash}
              </span>
              {chainVerified && (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {chainVerified}
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {!compact && (
              <Link
                to={`/user/tickets/${ticket.ticketId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Ticket
              </Link>
            )}
            <button
              type="button"
              onClick={handleDownloadTicketPass}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download Ticket
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download QR
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyOnBlockchain}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-50 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {verifying ? 'Verifying...' : 'Verify on Blockchain'}
            </button>
          </div>
        </div>

        <div className="border-t md:border-t-0 md:border-l border-slate-800/80 bg-[#080d1d] p-5 flex flex-col items-center justify-center">
          {qrDataUrl ? (
            <div className="rounded-xl bg-white p-2.5 shadow-sm">
              <img src={qrDataUrl} alt={`QR for ${ticket.ticketId}`} className="h-36 w-36" />
            </div>
          ) : (
            <div className="h-40 w-40 rounded-xl bg-slate-900 animate-pulse" />
          )}
          <p className="mt-2.5 text-[11px] font-mono text-slate-400 text-center">
            Single-Entry Cryptographic QR
          </p>
        </div>
      </div>
    </div>
  );
}
