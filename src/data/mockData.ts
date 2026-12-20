import type { SquadRecord } from '../types/gigst';
import {
  GIG_CATEGORIES,
  MEDIA_ASSETS,
  SEED_GIGS,
  SEED_NOTIFICATIONS,
  SEED_STUDENT,
  STUDENT_EARNINGS_SERIES,
} from './seedData';

export {
  GIG_CATEGORIES,
  MEDIA_ASSETS,
  SEED_GIGS as DEMO_GIGS,
  SEED_NOTIFICATIONS as INITIAL_NOTIFICATIONS,
  SEED_STUDENT as STUDENT_PROFILE,
  STUDENT_EARNINGS_SERIES,
};

export const STUDENT_SQUADS: SquadRecord[] = [
  {
    id: 'sq-1',
    name: 'Frame & Copy',
    specialty: 'Reels · Posters · Launch Copy',
    campus: 'IIIT Hyderabad',
    activeGig: 'Campus Fest Launch Kit',
    poolValue: 1800,
    splitSummary: '3 members · ₹600 each',
    completedGigs: 4,
    members: [
      { name: 'Aarav Kulkarni', role: 'Video & Motion', initials: 'AK', avatarUrl: MEDIA_ASSETS.studentAvatar },
      { name: 'Diya Menon', role: 'Visual Design', initials: 'DM' },
      { name: 'Kabir Rao', role: 'Social Copy', initials: 'KR' },
    ],
  },
  {
    id: 'sq-2',
    name: 'ShipWeekend',
    specialty: 'Landing Pages · UI QA · Decks',
    campus: 'Cross-Campus Remote',
    activeGig: 'Seed-Stage Demo Page Sprint',
    poolValue: 2400,
    splitSummary: '2 filled · 1 open seat',
    completedGigs: 3,
    openSlot: 'Looking for a Figma designer (₹800 share)',
    members: [
      { name: 'Aarav Kulkarni', role: 'Frontend Build', initials: 'AK', avatarUrl: MEDIA_ASSETS.studentAvatar },
      { name: 'Sana Mirza', role: 'QA & Copy', initials: 'SM' },
    ],
  },
  {
    id: 'sq-3',
    name: 'NightLens Collective',
    specialty: 'Event Stills · Aftermovies',
    campus: 'Gachibowli Chapters',
    activeGig: 'Open-Air Acoustic Night',
    poolValue: 1400,
    splitSummary: '2 photographers · ₹700 each',
    completedGigs: 6,
    members: [
      { name: 'Siddharth Nair', role: 'Stage Stills', initials: 'SN' },
      { name: 'Priya Hegde', role: 'BTS & Reels', initials: 'PH' },
    ],
  },
];
