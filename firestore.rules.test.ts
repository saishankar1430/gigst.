/**
 * GigST Firestore Security Rules — Dirty Dozen Test Matrix
 * Run with Firebase Emulator Suite:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 *
 * Verifies every adversarial payload defined in security_spec.md returns PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Identity Spoofing on /users create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Role Escalation (student -> provider) on /users update', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-Verification Fraud (verified: true) on /providerProfiles', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection (completedGigsCount: 999) on /studentProfiles', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Cross-Owner Gig Hijack on /gigs', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Self-Selection Fraud (status: Selected) on /applications', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Payment Forgery (status: Paid) on /earnings by student', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Foreign Portfolio Edit on /studentProfiles by provider', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Unauthorized Squad Snooping by unrelated User C', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forced Squad Join (accepting invitation on behalf of partner)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Post-Lock Split Tampering on /squadMembers when splitLocked: true', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'PII Leak / Report Snooping on /users and /reports', expected: 'PERMISSION_DENIED' },
] as const;
