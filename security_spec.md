# MobiWallet Malawi — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner & PII Isolation**: `/users/{userId}` and every subcollection under `/users/{userId}/...` contain PII (`email`, `phoneNumber`) and financial balances. Only the authenticated owner (`request.auth.uid == userId` with `email_verified == true`) or a verified Admin (`isAdmin()`) may read or list them. Blanket `isSignedIn()` reads on user records are strictly forbidden.
2. **No Self-Assigned Privilege Escalation**: On `/users/{userId}` creation, non-admin users MUST set `role == 'user'`. On update, `role`, `uid`, and `createdAt` are immutable for non-admins.
3. **Master Gate Relational Integrity**: Every subcollection write under `/users/{userId}/...` requires the parent `/users/{userId}` document to exist (`exists(...)`), and `ownerId` inside the subcollection document must equal `userId` and `request.auth.uid` (unless `isAdmin()`).
4. **Path Variable & Payload Size Hardening**: Every document ID path variable must satisfy `isValidId(id)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`). Every string field has explicit `.size()` bounds and arrays are strictly capped (`activeBundles <= 20`, `usageHistory <= 12`, `schedule <= 24`).
5. **Temporal Integrity**: `createdAt == request.time` on creation; `updatedAt == request.time` on updates; `createdAt` is immutable on update.
6. **Terminal State Locking**:
   - `/users/{userId}/transactions/{txId}`: Once `status` is `'Reversed'` or `'Failed'`, non-admins cannot update the transaction. Non-admin owners can only transition `'Successful'` -> `'Reversed'` (self-reversal) with `affectedKeys().hasOnly(['status', 'updatedAt'])`.
   - `/users/{userId}/loanApplications/{loanId}`: Once `status == 'Repaid'`, non-admins cannot mutate the loan record.
   - `/users/{userId}/pasavuteAdvances/{advanceId}`: Once `status == 'Repaid'`, non-admins cannot mutate the advance record.
   - `/incidentReports/{incidentId}`: Reporter may create (`status == 'Open'`), only `isAdmin()` may transition `status` between `'Open'` and `'Resolved'`.
   - `/auditLogs/{logId}` & `/users/{userId}/savingsTransactions/{id}` & `/users/{userId}/bundleShares/{id}`: Append-only (`update, delete: false`).
7. **Verified Email Mandate & Spoof Resistance**: All writes require `request.auth.token.email_verified == true`. Bootstrap admin email check (`jasonpheks@gmail.com`) MUST strictly require `email_verified == true`.
8. **Secure List Enforcement**: Every `allow list` rule evaluates `resource.data` or bound path ownership (`userId == request.auth.uid` or `resource.data.ownerId == request.auth.uid` or `isAdmin()`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Wallet Read**: Unauthenticated `get` on `/users/u1`.
2. **Cross-User PII Snooping**: Authenticated user `u2` calls `get` or `list` on `/users/u1` or `/users/u1/transactions`.
3. **Self-Assigned Admin Escalation on Signup**: User `u2` creates `/users/u2` with `{ "role": "admin", ... }`.
4. **Shadow Field Injection ("Ghost Field")**: User `u1` updates `/users/u1` including `"isVerified": true` or `"kycTier": "Bypass"`.
5. **Admin Email Spoof Without Email Verification**: Token has `email: "jasonpheks@gmail.com"` with `email_verified: false` attempting write to `/bundleCatalogue/bnd-evil`.
6. **Negative Financial Amount**: User `u1` creates `/users/u1/transactions/tx-neg` with `{ "amount": -50000, ... }`.
7. **Forged Client Timestamp**: User `u1` creates `/users/u1/transactions/tx-time` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Terminal State Bypass (Re-opening Repaid Loan)**: User `u1` updates `/users/u1/loanApplications/loan-1` where `existing().status == 'Repaid'` back to `status: 'Active'`.
9. **ID Poisoning Attack**: User `u1` attempts `create` at `/users/u1/beneficiaries/` with doc ID exceeding 128 chars or containing `$`/`..` characters.
10. **Denial-of-Wallet Oversized String / Unbounded Array**: User `u1` creates `/users/u1/accounts/acc-huge` with `activeBundles` array > 20 items or `alias` > 80 chars.
11. **Non-Admin Catalogue Tampering**: User `u2` (non-admin) updates `/bundleCatalogue/bnd-1` price to `0`.
12. **Audit Log Tampering / Deletion**: User `u1` attempts `update` or `delete` on `/auditLogs/aud-1`.
