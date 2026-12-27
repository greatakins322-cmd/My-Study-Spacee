# Security Specification — My Study Space Firestore Rules

## 1. Data Invariants
1. A user document in `/users/{userId}` can only be read or written by its owner (`request.auth.uid == userId`) or an administrator, and clients can never assign `role: 'admin'`.
2. A tutor profile in `/tutorProfiles/{tutorId}` created by a non-admin MUST have `isVerified == false` and `verificationStatus == 'pending'`. Only an administrator can approve verification.
3. Every booking in `/bookings/{bookingId}` MUST reference an existing tutor in `/tutorProfiles/{tutorId}` and atomically create a lock document at `/tutorSlotLocks/{slotKey}` in the same write batch (`existsAfter`).
4. Private records (`studentProfiles`, `calendarEvents`, `topicProgress`, `quizAttempts`, `focusSessions`, `quickHelpRequests`, `payments`, `creditTransactions`, `notifications`, `studyPlans`) are strictly readable/listable only when `resource.data.ownerId == request.auth.uid` (or `isAdmin()`).
5. `creditTransactions`, `quizAttempts`, `focusSessions`, and `adminAuditLogs` are append-only (updates and deletes denied for non-admins).
6. `safetyReports` can be created by verified signed-in users with `reporterId == request.auth.uid` and `status == 'open'`, and read/updated strictly by administrators.
7. All timestamps (`createdAt`, `updatedAt`) MUST equal `request.time`.
8. Document IDs are validated via `isValidId()` (`<= 128` chars, alphanumeric + `_` + `-`).

## 2. Dirty Dozen Attack Payloads
1. **Self-Admin Escalation**: `POST /users/u1` with `{ role: "admin" }` → `PERMISSION_DENIED`.
2. **Self-Verified Tutor**: `POST /tutorProfiles/t1` with `{ isVerified: true, verificationStatus: "approved" }` → `PERMISSION_DENIED`.
3. **Spoofed Owner**: `POST /calendarEvents/e1` with `{ ownerId: "victim-uid" }` → `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `PUT /users/u1` with `{ displayName: "Ok", isAdmin: true }` → `PERMISSION_DENIED`.
5. **Cross-User PII Read**: `GET /users/victim-uid` as attacker → `PERMISSION_DENIED`.
6. **Cross-User Booking Scraping**: `LIST /bookings` without `where('studentId', '==', uid)` → `PERMISSION_DENIED`.
7. **Unverified Admin Email Spoof**: Request with `email: "greatakins322@gmail.com"` and `email_verified: false` → `PERMISSION_DENIED`.
8. **Double Booking Bypass**: `POST /bookings/b2` without atomic `/tutorSlotLocks/{slotKey}` → `PERMISSION_DENIED`.
9. **Credit Ledger Tampering**: `DELETE /creditTransactions/tx1` as student → `PERMISSION_DENIED`.
10. **Status Jump on Safety Report**: `POST /safetyReports/r1` with `{ status: "resolved" }` → `PERMISSION_DENIED`.
11. **Oversized Poisoned ID**: `GET /tutorProfiles/${"a".repeat(200)}` → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `POST /focusSessions/f1` with `{ createdAt: "2020-01-01T00:00:00Z" }` → `PERMISSION_DENIED`.
