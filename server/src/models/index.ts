import { Schema, model, InferSchemaType } from 'mongoose';
import { randomUUID } from 'crypto';

const opts = { timestamps: true } as const;

/** Checklist item used by opportunities (tasks), learning (modules) and goals (milestones).
 *  `_id` is a string so the client can generate ids for optimistic updates. */
export const checkItemSchema = new Schema(
  {
    _id: { type: String, default: () => randomUUID() },
    title: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: false }
);

/* ---------------------------------- User ---------------------------------- */
const userSchema = new Schema(
  {
    uid: { type: String, required: true, unique: true, index: true },
    email: { type: String, trim: true },
    displayName: { type: String, trim: true },
    photoURL: { type: String },
  },
  opts
);
export const User = model('User', userSchema);

/* ------------------------------- Opportunity ------------------------------ */
export const OPP_STATUSES = ['Interested', 'Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'];
const opportunitySchema = new Schema(
  {
    uid: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    org: { type: String, trim: true, default: '' },
    type: { type: String, default: 'Other' },
    url: { type: String, trim: true, default: '' },
    deadline: { type: String, default: '' }, // YYYY-MM-DD
    dateApplied: { type: String, default: '' },
    status: { type: String, enum: OPP_STATUSES, default: 'Interested' },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    tasks: { type: [checkItemSchema], default: [] },
    notes: { type: String, default: '' },
    tags: { type: [String], default: [] },
  },
  opts
);
export const Opportunity = model('Opportunity', opportunitySchema);

/* --------------------------------- Learning ------------------------------- */
const learningSchema = new Schema(
  {
    uid: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    provider: { type: String, trim: true, default: '' },
    type: { type: String, default: 'Course' },
    link: { type: String, trim: true, default: '' },
    modules: { type: [checkItemSchema], default: [] },
    targetDate: { type: String, default: '' },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    status: { type: String, enum: ['Not Started', 'In Progress', 'Completed'], default: 'Not Started' },
    certificateLink: { type: String, trim: true, default: '' },
    notes: { type: String, default: '' },
  },
  opts
);
export const Learning = model('Learning', learningSchema);

/* -------------------------------- FuturePlan ------------------------------ */
const futurePlanSchema = new Schema(
  {
    uid: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    targetMonth: { type: String, default: '' }, // YYYY-MM, empty = someday
    category: { type: String, default: 'Career' },
    status: { type: String, enum: ['Someday', 'Planned', 'Completed'], default: 'Planned' },
    completedAt: { type: String, default: '' },
  },
  opts
);
export const FuturePlan = model('FuturePlan', futurePlanSchema);

/* ----------------------------------- Goal --------------------------------- */
const goalSchema = new Schema(
  {
    uid: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    targetDate: { type: String, default: '' },
    milestones: { type: [checkItemSchema], default: [] },
    status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
  },
  opts
);
export const Goal = model('Goal', goalSchema);

/* --------------------------------- Reminder ------------------------------- */
const reminderSchema = new Schema(
  {
    uid: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    date: { type: String, default: '' },
    done: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  opts
);
export const Reminder = model('Reminder', reminderSchema);

export type UserDoc = InferSchemaType<typeof userSchema>;
