import type { ApplicationStatus } from '../types/gigst';

/**
 * Validates that a string is a properly formed http/https URL.
 */
export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Strict finite-state transition table for GigST applications & assignments.
 * Prevents invalid jumps like Applied -> Paid or Rejected -> Selected.
 */
const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  Applied: ['Selected', 'Rejected'],
  Selected: ['In Progress', 'Submitted'],
  'In Progress': ['Submitted'],
  Submitted: ['Submitted', 'Revision Requested', 'Approved'],
  'Revision Requested': ['Submitted'],
  Approved: ['Paid'],
  Paid: [],
  Rejected: [],
};

export function canTransitionApplicationStatus(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
