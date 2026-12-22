# Security Specification — KasKu Personal Finance

## 1. Data Invariants

1. **Strict Owner Isolation**: Every document lives under `/users/{userId}` and can only be read, created, updated, or deleted when `request.auth.uid == userId` and `resource.data.uid == request.auth.uid` (for existing docs) / `request.resource.data.uid == request.auth.uid` (for incoming docs).
2. **Email Verification Gate**: All write operations require `request.auth.token.email_verified == true`.
3. **PII Separation**: User email is isolated inside `/users/{userId}/private/info` and never exposed in the main profile document or to other users.
4. **Relational Integrity**: A `Transaction` cannot be created unless both its referenced `walletId` and `categoryId` exist (or are created in the same atomic batch via `existsAfter`) under the same owner. A `Budget` cannot be created unless its referenced `categoryId` exists under the same owner.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on both create and update.
6. **Date/Month Consistency**: A `Transaction`'s `monthKey` (`YYYY-MM`) must strictly match the first 7 characters of its `date` (`YYYY-MM-DD`).
7. **Deterministic Numeric Bounds**: Transaction `amount` and Budget `limitAmount` must be `> 0` and `<= 999999999999`. Wallet `initialBalance` must be `>= 0` and `<= 999999999999`.
8. **Shadow Field Prevention**: Every entity enforces strict `keys().hasAll(...)` and `keys().hasOnly(...)` inside its `isValid[Entity]` helper plus `affectedKeys().hasOnly(...)` on every update action.
9. **ID Poisoning Guard**: Every document ID path variable is validated with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) for `get`, `create`, `update`, and `delete`.

## 2. The "Dirty Dozen" Attack Payloads

1. **Cross-User Read/Write (Identity Spoofing)**: User A writes `/users/userB/transactions/tx1` with `{ uid: "userA", ... }`. → Rejected by `isOwner(userId)`.
2. **UID Tampering Inside Own Path**: User A writes `/users/userA/transactions/tx1` with `{ uid: "userB", ... }`. → Rejected by `data.uid == request.auth.uid`.
3. **Shadow Field Injection**: User A adds `isAdmin: true` or `verified: true` to `/users/userA/wallets/w1`. → Rejected by `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
4. **Negative Transaction Amount**: User A creates transaction with `{ amount: -50000 }`. → Rejected by `data.amount > 0`.
5. **Extreme Value Overflow ("Denial of Wallet" / Corruption)**: User A creates wallet with `{ initialBalance: 1e20 }`. → Rejected by `<= 999999999999`.
6. **Forged Timestamp**: User A creates transaction with client-supplied `{ createdAt: "2020-01-01T00:00:00Z" }`. → Rejected by `incoming().createdAt == request.time`.
7. **Immutable Field Mutation**: User A updates transaction to change `createdAt` or `uid`. → Rejected by immutability checks and `affectedKeys().hasOnly(...)`.
8. **Unverified Email Write**: Authenticated user with `email_verified: false` tries to create a wallet. → Rejected by `isVerifiedUser()`.
9. **ID Poisoning**: User A tries to create `/users/userA/transactions/<1500-char-string>`. → Rejected by `isValidId(transactionId)`.
10. **Mismatched Date & MonthKey**: User A creates transaction with `{ date: "2026-12-22", monthKey: "2025-01" }`. → Rejected by `data.date[0:7] == data.monthKey`.
11. **Orphaned Reference**: User A creates transaction pointing to non-existent `walletId: "ghost_wallet"`. → Rejected by `existsAfter(...)`.
12. **Blanket List Query / Cross-Tenant Scrape**: User A queries `/users/userB/transactions` or tries to list without ownership match. → Rejected by `isOwner(userId) && existing().uid == request.auth.uid`.
