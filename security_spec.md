# Phase 0: Payload-First Security TDD Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Global Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Catalog Configuration Integrity (`/catalog_configs/{configId}`)**:
   - `configId` must equal `'main'` and pass `isValidId(configId)`.
   - Public visitors may read (`get`) `/catalog_configs/main` so live product updates, prices, and company logos appear on all devices immediately.
   - Only a verified administrator (`isAdmin()`) may `create` or `update` `/catalog_configs/main`, and `updatedByUid` must equal `request.auth.uid` with `updatedAt == request.time`.
3. **RFQ Orders Isolation & Terminal State Locking (`/rfq_orders/{orderId}`)**:
   - Only a verified authenticated user (`isVerifiedUser()`) can create an order, and `incoming().customerUid == request.auth.uid`, `incoming().status == 'pending'`, `incoming().createdAt == request.time`, and `incoming().updatedAt == request.time`.
   - A customer can only read (`get`, `list`) their own orders (`resource.data.customerUid == request.auth.uid`), while the verified primary admin (`barikalaamri80@gmail.com`) can read (`get`, `list`) all orders.
   - Neither `get()` nor `exists()` is used inside `allow list` to prevent $O(n)$ read cost explosions.
   - Once an order reaches a terminal status (`'delivered'` or `'cancelled'`), non-admin updates are locked (`!(existing().status in ['delivered', 'cancelled']) || isAdmin()`).
   - Immutable fields (`orderRef`, `customerUid`, `createdAt`) cannot be altered during updates.
4. **Admin Escalation Prevention (`/admins/{adminUid}`)**:
   - Only the bootstrapped verified owner (`request.auth.token.email == 'barikalaamri80@gmail.com' && request.auth.token.email_verified == true`) can create, update, or delete documents in `/admins/{adminUid}`.

## 2. The "Dirty Dozen" Payloads
1. **Payload 1 (Identity Spoofing on RFQ Create)**: Authenticated user `user_A` attempts to create `/rfq_orders/ord_1` with `customerUid: "user_B"`. -> `PERMISSION_DENIED`.
2. **Payload 2 (Unverified Email Admin Spoof)**: Attacker with `email: "barikalaamri80@gmail.com"` but `email_verified: false` attempts to write to `/catalog_configs/main`. -> `PERMISSION_DENIED`.
3. **Payload 3 (Shadow / Ghost Field Injection on Order Create)**: Valid order payload plus extra key `isApprovedByAdmin: true`. -> `PERMISSION_DENIED` via `hasOnly()`.
4. **Payload 4 (Path ID Poisoning)**: Attacker targets `/rfq_orders/invalid..id$$` or 200-char ID. -> `PERMISSION_DENIED` via `isValidId()`.
5. **Payload 5 (Denial-of-Wallet Oversized String)**: Attacker sends 50,000-char `itemsSummary` (limit 10,000) in `/rfq_orders/ord_1`. -> `PERMISSION_DENIED`.
6. **Payload 6 (State Shortcutting on Create)**: Customer creates `/rfq_orders/ord_1` with initial `status: "confirmed"` instead of `"pending"`. -> `PERMISSION_DENIED`.
7. **Payload 7 (Terminal State Mutation)**: Customer attempts to update `/rfq_orders/ord_1` after `status` is already `"delivered"`. -> `PERMISSION_DENIED`.
8. **Payload 8 (Immutable Field Tampering)**: Admin or customer attempts to change `createdAt` or `customerUid` during an update on `/rfq_orders/ord_1`. -> `PERMISSION_DENIED`.
9. **Payload 9 (Timestamp Forgery)**: Client passes a past or future timestamp instead of `request.time` for `createdAt` or `updatedAt`. -> `PERMISSION_DENIED`.
10. **Payload 10 (Unauthorized Cross-Tenant Order Read/List)**: Authenticated user `user_A` attempts to `get` or `list` orders where `customerUid == "user_B"`. -> `PERMISSION_DENIED`.
11. **Payload 11 (Self-Assigned Admin Privilege Escalation)**: Regular user `user_A` attempts to create `/admins/user_A`. -> `PERMISSION_DENIED`.
12. **Payload 12 (Value Poisoning on Update)**: User updates allowed key `status` on `/rfq_orders/ord_1` to `"hacked_status"` or a boolean `true`. -> `PERMISSION_DENIED` via `isValidRfqOrder(incoming())`.
