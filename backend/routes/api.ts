import { Router } from 'express';
import { requireFirebaseAuth } from '../middleware/auth';
import {
  generalApiRateLimiter,
  paymentRateLimiter,
  scannerRateLimiter,
} from '../middleware/rateLimit';
import {
  handleCreateOrder,
  handlePaymentConfig,
  handleVerifyPayment,
} from '../controllers/paymentController';
import {
  handleBlockchainVerifyAndCheckIn,
  handleVerifyScanPayload,
} from '../controllers/scannerController';
import {
  handleGetBlockchainStatus,
  handleRegisterEventOnChain,
  handleVerifyTicketOnChain,
} from '../controllers/blockchainController';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'BlockTicket API', timestamp: new Date().toISOString() });
});

apiRouter.get('/blockchain/status', generalApiRateLimiter, handleGetBlockchainStatus);
apiRouter.get('/payments/config', generalApiRateLimiter, handlePaymentConfig);

// Authenticated Payment & Ticket Issuance Routes
apiRouter.post('/payments/create-order', paymentRateLimiter, requireFirebaseAuth, handleCreateOrder);
apiRouter.post('/payments/verify', paymentRateLimiter, requireFirebaseAuth, handleVerifyPayment);

// Authenticated Scanner & Anti-Fraud Verification Routes
apiRouter.post('/scanner/parse', scannerRateLimiter, requireFirebaseAuth, handleVerifyScanPayload);
apiRouter.post(
  '/scanner/blockchain',
  scannerRateLimiter,
  requireFirebaseAuth,
  handleBlockchainVerifyAndCheckIn
);

// Authenticated Blockchain Ledger Routes
apiRouter.post(
  '/blockchain/verify-ticket',
  generalApiRateLimiter,
  requireFirebaseAuth,
  handleVerifyTicketOnChain
);
apiRouter.post(
  '/blockchain/register-event',
  generalApiRateLimiter,
  requireFirebaseAuth,
  handleRegisterEventOnChain
);

export default apiRouter;
