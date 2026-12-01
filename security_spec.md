# Security Specification & Invariants

## 1. Data Invariants
1. **Role Integrity**: A user registering themselves can only create a profile with `role: 'customer'` (except the bootstrapped admin email with verified email). Customers cannot escalate their `role` on update.
2. **Event Capacity Integrity**: An event starts with `ticketsSold == 0`. Customer booking transactions can only increment `ticketsSold` up to `capacity` while `existing.status == 'Published'`, and never alter `ticketPrice`, `capacity`, `name`, or `createdBy`.
3. **Atomic Booking & Ticket Creation**: A ticket cannot be created without an accompanying `Booking` and `Payment` (`paymentStatus: 'Successful'`) committed atomically in the same Firestore transaction (`existsAfter`), and every newly created ticket must start in `ticketStatus: 'Valid'` and `checkInStatus: 'NotCheckedIn'`.
4. **One-Time Atomic Check-In (Terminal State Lock)**: Only Admin or Staff (`isStaffOrAdmin()`) can transition a ticket from `ticketStatus: 'Valid'` and `checkInStatus: 'NotCheckedIn'` to `ticketStatus: 'Used'` and `checkInStatus: 'CheckedIn'`. Once `Used`, `Cancelled`, or `Refunded`, staff check-in updates are strictly blocked.
5. **PII Isolation**: User profiles containing emails can only be read by the account owner or an Admin (`isOwner(userId) || isAdmin()`).
6. **Temporal Integrity**: All `createdAt`, `scanTime`, and `checkedInAt` timestamps must equal `request.time`.
7. **Path Variable & Payload Size Hardening**: All document IDs match `^[a-zA-Z0-9_\\-]+$` and are `<= 128` characters; all strings and arrays enforce strict `.size()` caps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation on Create**: `{ uid: "attacker", fullName: "Attacker", email: "a@b.com", role: "admin", createdAt: serverTimestamp }` -> `PERMISSION_DENIED`.
2. **Role Escalation on Update**: `{ uid: "cust1", fullName: "Cust", email: "c@b.com", role: "admin", createdAt: existing }` -> `PERMISSION_DENIED`.
3. **Ghost Field Injection (Shadow Update)**: Event update adding `{ isFeatured: true }` -> `PERMISSION_DENIED`.
4. **Email Spoofing Without Verification**: Auth token `{ email: "skarafath79@gmail.com", email_verified: false }` trying admin write -> `PERMISSION_DENIED`.
5. **PII Blanket Read**: Customer A calling `get` on `/users/customerB` -> `PERMISSION_DENIED`.
6. **Overselling Event Capacity**: Booking update setting `ticketsSold: 105` when `capacity: 100` -> `PERMISSION_DENIED`.
7. **Price Tampering During Booking**: Customer update changing `ticketPrice: 0` alongside `ticketsSold` -> `PERMISSION_DENIED`.
8. **Orphaned Ticket Creation Without Payment**: Creating `/tickets/t1` directly without atomic `/bookings/b1` + `/payments/b1_pay` -> `PERMISSION_DENIED`.
9. **Pre-Used or Fraudulent Ticket Creation**: Creating `/tickets/t1` with `paymentStatus: "Pending"` or `ticketStatus: "Used"` -> `PERMISSION_DENIED`.
10. **Duplicate Check-In Replay**: Staff trying to update an already `'Used'` ticket again -> `PERMISSION_DENIED`.
11. **Customer Self-Check-In**: Ticket owner trying to update `ticketStatus: 'Used'` -> `PERMISSION_DENIED`.
12. **Resource Poisoning / Path Traversal ID**: Document ID `'../admin/' + 'A'.repeat(500)` or 1MB string in `ticketHash` -> `PERMISSION_DENIED`.
