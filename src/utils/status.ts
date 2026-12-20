import type { ApplicationRecord, ApplicationStatus } from '../types/gigst';

export type StatusTone = 'neutral' | 'amber' | 'green' | 'teal' | 'red';

export interface StatusMeta {
  label: string;
  tone: StatusTone;
  textClass: string;
  pillClass: string;
  dotClass: string;
  needsStudentAction?: boolean;
  needsProviderAction?: boolean;
}

const TONE_CLASSES: Record<
  StatusTone,
  { text: string; pill: string; dot: string }
> = {
  neutral: {
    text: 'text-[#A5A8B0]',
    pill: 'bg-[#22252B] border-[#F6F5F2]/12 text-[#D6D8DF]',
    dot: 'bg-[#737781]',
  },
  amber: {
    text: 'text-[#F5B441]',
    pill: 'bg-[#F5B441]/12 border-[#F5B441]/30 text-[#F5B441]',
    dot: 'bg-[#F5B441]',
  },
  green: {
    text: 'text-[#48C78E]',
    pill: 'bg-[#48C78E]/12 border-[#48C78E]/30 text-[#48C78E]',
    dot: 'bg-[#48C78E]',
  },
  teal: {
    text: 'text-[#48CBB4]',
    pill: 'bg-[#48CBB4]/12 border-[#48CBB4]/30 text-[#48CBB4]',
    dot: 'bg-[#48CBB4]',
  },
  red: {
    text: 'text-[#F04452]',
    pill: 'bg-[#F04452]/12 border-[#F04452]/30 text-[#F04452]',
    dot: 'bg-[#F04452]',
  },
};

export function getApplicationStatusMeta(
  status: ApplicationStatus,
  options?: { shortlisted?: boolean; context?: 'student' | 'provider' },
): StatusMeta {
  const context = options?.context ?? 'student';

  if (status === 'Applied' && options?.shortlisted) {
    const tone: StatusTone = 'amber';
    return {
      label: 'Shortlisted',
      tone,
      textClass: TONE_CLASSES[tone].text,
      pillClass: TONE_CLASSES[tone].pill,
      dotClass: TONE_CLASSES[tone].dot,
      needsProviderAction: true,
    };
  }

  switch (status) {
    case 'Applied': {
      const tone: StatusTone = context === 'provider' ? 'amber' : 'neutral';
      return {
        label: 'Applied',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsProviderAction: true,
      };
    }
    case 'Selected': {
      const tone: StatusTone = 'amber';
      return {
        label: 'Selected',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsStudentAction: true,
      };
    }
    case 'In Progress': {
      const tone: StatusTone = 'teal';
      return {
        label: 'In progress',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsStudentAction: true,
      };
    }
    case 'Submitted': {
      const tone: StatusTone = context === 'provider' ? 'amber' : 'neutral';
      return {
        label: 'Submitted',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsProviderAction: true,
      };
    }
    case 'Revision Requested': {
      const tone: StatusTone = 'amber';
      return {
        label: 'Revision requested',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsStudentAction: true,
      };
    }
    case 'Approved': {
      const tone: StatusTone = 'green';
      return {
        label: context === 'provider' ? 'Payment pending' : 'Approved',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
        needsProviderAction: true,
      };
    }
    case 'Paid': {
      const tone: StatusTone = 'green';
      return {
        label: 'Paid (simulated)',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
      };
    }
    case 'Rejected': {
      const tone: StatusTone = 'neutral';
      return {
        label: 'Rejected',
        tone,
        textClass: TONE_CLASSES[tone].text,
        pillClass: TONE_CLASSES[tone].pill,
        dotClass: TONE_CLASSES[tone].dot,
      };
    }
  }
}

export function getShortStatusLabel(status: ApplicationStatus): string {
  return getApplicationStatusMeta(status).label;
}

export function isStudentActionRequired(app: ApplicationRecord): boolean {
  return (
    app.status === 'Selected' ||
    app.status === 'In Progress' ||
    app.status === 'Revision Requested'
  );
}

export function getDeliverablePreview(
  deliverables?: string[],
  fallback?: string,
): string {
  if (deliverables && deliverables.length > 0 && deliverables[0].trim()) {
    const first = deliverables[0].trim();
    if (deliverables.length > 1) {
      return `${first} (+${deliverables.length - 1} more)`;
    }
    return first;
  }
  return fallback?.trim() || 'Short campus micro-gig deliverable.';
}
