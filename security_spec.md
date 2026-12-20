# GigST Security Specification (Phase 0 — Payload-First TDD)

## Core Data Invariants
1. **Immutable Roles & PII Isolation**: `users/{uid}` is readable/writable only by `request.auth.uid == uid`; `role` cannot be changed after account creation. Emails are never stored in public `studentProfiles` or `providerProfiles`.
2. **Owner-Only Profile & Gig Control**: Students edit only `studentProfiles/{uid}` where `uid == request.auth.uid`. Providers manage only `gigs/{gigId}` where `providerId == request.auth.uid`. Providers cannot modify student profiles/portfolios, and cannot self-assign `verified: true`.
3. **Decision Separation**: Students can submit an application (`status: 'Applied'`) but cannot change `status` to `Selected`, `Approved`, `Paid`, or `shortlisted: true`.
4. **Payment Ledger Protection**: Only the gig's `providerId` can create or advance `earnings/{earningId}` statuses (`On hold` → `Payable` → `Paid`). Ordinary students have read-only access to their own `earnings`.
5. **Squad Consent & Access Boundary**: Only `creatorUid`, listed `memberUids`, or the target gig's `providerId` can read a squad, its member agreements, or its invitations. A partner is never added without accepting a `squadInvitations` doc (`toUid == request.auth.uid`).
6. **Split Lock & Joint Submission Eligibility**: Once a squad is selected (`splitLocked == true`), member `shareAmount` values cannot be altered by students. Payment eligibility advances independently per member (`On hold` → `Payable` → `Paid`) only after both members submit and the provider approves that member.
7. **Storage Upload Boundaries**: Uploads are restricted by authenticated UID path, allowlisted MIME types, and max sizes (5 MB images, 15 MB work attachments).

## The "Dirty Dozen" Attack Payloads (Must Return `PERMISSION_DENIED`)
1. **Identity Spoofing on User Create**: Student creates `/users/victimUid` with `uid: "victimUid"`.
2. **Role Escalation**: Student updates `/users/{ownUid}` setting `role: "provider"`.
3. **Self-Verification Fraud**: Provider updates `/providerProfiles/{ownUid}` setting `verified: true`.
4. **Shadow Field Injection**: Student updates `/studentProfiles/{ownUid}` injecting ghost field `completedGigsCount: 999` or `isAdmin: true`.
5. **Cross-Owner Gig Hijack**: Provider B updates `/gigs/{gigOwnedByA}` changing `payment` or `status`.
6. **Self-Selection Fraud**: Student updates `/applications/{ownAppId}` setting `status: "Selected"` or `shortlisted: true`.
7. **Payment Forgery**: Student creates or updates `/earnings/{earningId}` setting `status: "Paid"` and `amount: 99999`.
8. **Foreign Portfolio Edit**: Provider writes to `/studentProfiles/{studentUid}` modifying `portfolioLinks`.
9. **Unauthorized Squad Snooping**: Unrelated User C reads `/squads/{squadAB}` or lists `/squads` without matching `memberUids`.
10. **Forced Squad Join**: User A writes `/squadInvitations/{invId}` with `status: "accepted"` on behalf of User B.
11. **Post-Lock Split Tampering**: Student A updates `/squadMembers/{memberId}` changing `shareAmount` when parent squad has `splitLocked: true`.
12. **PII Leak / Report Snooping**: User B reads `/users/{userA}` or lists `/reports` submitted by others.
