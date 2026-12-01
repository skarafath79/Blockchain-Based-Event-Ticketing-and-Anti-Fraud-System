export type UserRole = 'admin' | 'customer' | 'staff';

export type EventCategory =
  | 'Technology'
  | 'Workshop'
  | 'Cultural'
  | 'Conference'
  | 'Sports'
  | 'Music';

export type EventStatus =
  | 'Draft'
  | 'Published'
  | 'Sold Out'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Successful' | 'Failed' | 'Refunded';
export type BookingStatus = 'Confirmed' | 'Cancelled' | 'Refunded';
export type TicketStatus = 'Valid' | 'Used' | 'Cancelled' | 'Refunded';
export type CheckInStatus = 'NotCheckedIn' | 'CheckedIn';
export type BlockchainMode = 'HARDHAT_LOCAL' | 'SIMULATED';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: any;
}

export interface EventItem {
  eventId: string;
  name: string;
  description: string;
  imageUrl: string;
  category: EventCategory;
  venue: string;
  city: string;
  date: string;
  startTime: string;
  endTime: string;
  organizer: string;
  ticketPrice: number;
  capacity: number;
  ticketsSold: number;
  maxTicketsPerUser: number;
  bookingStartDate: string;
  bookingEndDate: string;
  status: EventStatus;
  blockchainEventId?: number;
  createdBy: string;
  createdAt: any;
}

export interface BookingRecord {
  bookingId: string;
  userId: string;
  eventId: string;
  eventName: string;
  holderName: string;
  quantity: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  createdAt: any;
}

export interface TicketRecord {
  ticketId: string;
  bookingId: string;
  userId: string;
  holderName: string;
  eventId: string;
  eventName: string;
  ticketPrice: number;
  ticketHash: string;
  qrToken: string;
  paymentStatus: PaymentStatus;
  ticketStatus: TicketStatus;
  checkInStatus: CheckInStatus;
  blockchainTxHash: string;
  blockchainMode: BlockchainMode;
  createdAt: any;
  checkedInAt?: any;
}

export interface PaymentRecord {
  paymentId: string;
  bookingId: string;
  userId: string;
  amount: number;
  provider: 'Razorpay' | 'DemoPayment';
  paymentStatus: PaymentStatus;
  providerTransactionId: string;
  createdAt: any;
}

export interface BlockchainRecord {
  recordId: string;
  ticketId: string;
  eventId: string;
  userId: string;
  ticketHash: string;
  network: string;
  contractAddress: string;
  transactionHash: string;
  registrationStatus: 'Registered' | 'Simulated';
  verificationStatus: 'Verified' | 'Pending' | 'CheckedIn' | 'Revoked';
  createdAt: any;
}

export interface CheckInRecord {
  checkInId: string;
  ticketId: string;
  eventId: string;
  holderName: string;
  scannedBy: string;
  status: 'VALID' | 'DUPLICATE' | 'INVALID';
  scanTime: any;
  reason: string;
}

export interface AuditLogRecord {
  logId: string;
  action: string;
  actorId: string;
  targetId: string;
  details: string;
  createdAt: any;
}

export interface IssuedTicketPayload {
  ticketId: string;
  ticketHash: string;
  qrToken: string;
  blockchainTxHash: string;
  blockchainMode: BlockchainMode;
  network: string;
  contractAddress: string;
  registrationStatus: 'Registered' | 'Simulated';
}

export interface PaymentOrderResponse {
  orderId: string;
  amount: number;
  currency: 'INR';
  provider: 'Razorpay' | 'DemoPayment';
  razorpayKeyId?: string;
  isDemoMode: boolean;
}

export interface VerifyPaymentResponse {
  verified: boolean;
  bookingId: string;
  paymentId: string;
  providerTransactionId: string;
  provider: 'Razorpay' | 'DemoPayment';
  totalAmount: number;
  issuedTickets: IssuedTicketPayload[];
}

export interface BlockchainSystemStatus {
  mode: BlockchainMode;
  connected: boolean;
  network: string;
  contractAddress: string;
  blockNumber: number | null;
}

export interface ScanResultDisplay {
  verdict: 'VALID' | 'DUPLICATE' | 'INVALID';
  ticketId: string;
  holderName?: string;
  eventName?: string;
  eventId?: string;
  paymentStatus?: string;
  firstCheckInAt?: string;
  reason: string;
  blockchainVerified?: boolean;
  blockchainMode?: BlockchainMode;
  scannedAt: string;
}
