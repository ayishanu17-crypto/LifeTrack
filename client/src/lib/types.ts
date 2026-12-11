export const OPP_STATUSES = ['Interested', 'Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'] as const;
export type OppStatus = (typeof OPP_STATUSES)[number];
export const OPP_TYPES = ['Internship', 'Fellowship', 'Scholarship', 'Hackathon', 'Ambassador Program', 'Job', 'Competition', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type Priority = (typeof PRIORITIES)[number];
export const LEARNING_TYPES = ['Course', 'Certification', 'Technical Program', 'Workshop', 'Bootcamp'];
export const LEARNING_STATUSES = ['Not Started', 'In Progress', 'Completed'] as const;
export type LearningStatus = (typeof LEARNING_STATUSES)[number];
export const PLAN_CATEGORIES = ['Career', 'Learning', 'Personal', 'Travel', 'Health', 'Finance'];

export interface CheckItem {
  _id: string;
  title: string;
  done: boolean;
}

interface Base {
  _id: string;
  createdAt?: string;
}

export interface Opportunity extends Base {
  name: string;
  org: string;
  type: string;
  url: string;
  deadline: string;
  dateApplied: string;
  status: OppStatus;
  priority: Priority;
  tasks: CheckItem[];
  notes: string;
  tags: string[];
}

export interface Learning extends Base {
  name: string;
  provider: string;
  type: string;
  link: string;
  modules: CheckItem[];
  targetDate: string;
  progress: number;
  status: LearningStatus;
  certificateLink: string;
  notes: string;
}

export interface FuturePlan extends Base {
  title: string;
  description: string;
  targetMonth: string; // YYYY-MM or '' for someday
  category: string;
  status: 'Someday' | 'Planned' | 'Completed';
  completedAt: string;
}

export interface Goal extends Base {
  title: string;
  description: string;
  targetDate: string;
  milestones: CheckItem[];
  status: 'Active' | 'Completed';
}

export interface Reminder extends Base {
  title: string;
  date: string;
  done: boolean;
  notes: string;
}

export interface Collections {
  opportunities: Opportunity;
  learning: Learning;
  plans: FuturePlan;
  goals: Goal;
  reminders: Reminder;
}
export type CollectionName = keyof Collections;
export const COLLECTION_NAMES: CollectionName[] = ['opportunities', 'learning', 'plans', 'goals', 'reminders'];
