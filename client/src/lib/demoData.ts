import { addDays, uid } from './utils';
import type { CheckItem, Collections } from './types';

const items = (...rows: [string, boolean?][]): CheckItem[] => rows.map(([title, done]) => ({ _id: uid(), title, done: !!done }));
const pct = (c: CheckItem[]) => Math.round((c.filter((i) => i.done).length / c.length) * 100);
const month = (offset: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Realistic sample data, dated relative to "today" so the dashboard always looks alive. */
export function buildDemoData(): { [K in keyof Collections]: Omit<Collections[K], '_id'>[] } {
  const mod1 = items(['Section 1: Setup & tooling', true], ['Section 2: Core concepts', true], ['Section 3: Hooks & state', true], ['Section 4: Routing & data fetching'], ['Section 5: Testing'], ['Section 6: Capstone project']);
  const mod2 = items(['Module 1: Cloud fundamentals', true], ['Module 2: Compute & storage', true], ['Module 3: Networking'], ['Module 4: Security & IAM'], ['Module 5: Practice exam']);
  const mod3 = items(['Arrays & hashing', true], ['Two pointers', true], ['Sliding window', true], ['Trees & graphs'], ['Dynamic programming'], ['Mock interviews']);
  const mod4 = items(['Prompting basics', true], ['Retrieval & embeddings', true], ['Agents & tools', true], ['Evaluation', true], ['Final project', true]);

  return {
    opportunities: [
      { name: 'Software Engineering Intern', org: 'Microsoft', type: 'Internship', url: 'https://careers.microsoft.com', deadline: addDays(2), dateApplied: '', status: 'Interested', priority: 'High', tasks: items(['Tailor resume', true], ['Prepare cover letter'], ['Submit portal form'], ['Follow up with recruiter']), notes: 'Referral from Priya — mention distributed systems project.', tags: ['big-tech', 'summer'] },
      { name: 'Google STEP Intern', org: 'Google', type: 'Internship', url: 'https://careers.google.com', deadline: addDays(6), dateApplied: '', status: 'Interested', priority: 'High', tasks: items(['Update resume', true], ['Write essay responses'], ['Submit application']), notes: '', tags: ['big-tech'] },
      { name: 'MLH Global Hack Week', org: 'Major League Hacking', type: 'Hackathon', url: 'https://mlh.io', deadline: addDays(9), dateApplied: addDays(-3), status: 'Applied', priority: 'Medium', tasks: items(['Register', true], ['Form a team', true], ['Pick a problem track'], ['Submit demo video']), notes: '', tags: ['hackathon', 'team'] },
      { name: 'Rhodes-style Merit Scholarship', org: 'Foundation for Global Leaders', type: 'Scholarship', url: 'https://example.org/scholarship', deadline: addDays(21), dateApplied: '', status: 'Interested', priority: 'Medium', tasks: items(['Request 2 recommendation letters'], ['Draft personal statement'], ['Collect transcripts']), notes: 'Essay theme: impact through technology.', tags: ['funding'] },
      { name: 'Open Source Fellowship', org: 'GitHub Education', type: 'Fellowship', url: 'https://github.com/education', deadline: addDays(-4), dateApplied: addDays(-9), status: 'Shortlisted', priority: 'Medium', tasks: items(['Submit application', true], ['Record intro video', true], ['Prepare project pitch']), notes: 'Pitch: accessibility linter.', tags: ['open-source'] },
      { name: 'Frontend Developer Intern', org: 'Atlassian', type: 'Internship', url: 'https://atlassian.com/careers', deadline: addDays(-12), dateApplied: addDays(-14), status: 'Assessment', priority: 'High', tasks: items(['Submit application', true], ['Complete online assessment'], ['Review system design basics']), notes: 'OA window closes in 5 days.', tags: ['big-tech'] },
      { name: 'Backend Engineer Intern', org: 'Stripe', type: 'Internship', url: 'https://stripe.com/jobs', deadline: addDays(-20), dateApplied: addDays(-22), status: 'Interview', priority: 'High', tasks: items(['Submit application', true], ['Pass recruiter screen', true], ['Prepare for technical round'], ['Send thank-you note']), notes: 'Technical interview this week.', tags: ['fintech'] },
      { name: 'Campus Ambassador', org: 'Notion', type: 'Ambassador Program', url: 'https://notion.so/campus', deadline: addDays(-30), dateApplied: addDays(-32), status: 'Selected', priority: 'Low', tasks: items(['Apply', true], ['Complete onboarding call', true], ['Plan first campus event', true]), notes: '', tags: ['community'] },
      { name: 'Data Science Intern', org: 'Spotify', type: 'Internship', url: 'https://lifeatspotify.com', deadline: addDays(-25), dateApplied: addDays(-26), status: 'Rejected', priority: 'Medium', tasks: items(['Submit application', true], ['Ask for feedback']), notes: 'Ask for feedback and re-apply in the spring.', tags: [] },
      { name: 'Smart India Hackathon', org: 'Govt. of India', type: 'Competition', url: 'https://sih.gov.in', deadline: addDays(30), dateApplied: '', status: 'Interested', priority: 'Low', tasks: items(['Assemble team of 6'], ['Shortlist problem statements']), notes: '', tags: ['team'] },
    ],
    learning: [
      { name: 'Advanced React & TypeScript', provider: 'Frontend Masters', type: 'Course', link: 'https://frontendmasters.com', modules: mod1, targetDate: addDays(18), progress: pct(mod1), status: 'In Progress', certificateLink: '', notes: 'Finish routing section before the Atlassian OA.' },
      { name: 'AWS Cloud Practitioner', provider: 'Amazon Web Services', type: 'Certification', link: 'https://aws.amazon.com/certification', modules: mod2, targetDate: addDays(35), progress: pct(mod2), status: 'In Progress', certificateLink: '', notes: 'Exam booked — schedule practice tests.' },
      { name: 'DSA Interview Bootcamp', provider: 'NeetCode', type: 'Bootcamp', link: 'https://neetcode.io', modules: mod3, targetDate: addDays(12), progress: pct(mod3), status: 'In Progress', certificateLink: '', notes: '' },
      { name: 'Applied LLM Engineering', provider: 'DeepLearning.AI', type: 'Technical Program', link: 'https://deeplearning.ai', modules: mod4, targetDate: addDays(-6), progress: 100, status: 'Completed', certificateLink: 'https://example.com/certificate/123', notes: 'Capstone: RAG assistant for my notes.' },
    ],
    plans: [
      { title: 'Publish portfolio v2', description: 'Case studies for 3 projects, with metrics.', targetMonth: month(0), category: 'Career', status: 'Planned', completedAt: '' },
      { title: 'Contribute 3 PRs to an OSS project', description: '', targetMonth: month(1), category: 'Career', status: 'Planned', completedAt: '' },
      { title: 'Attend a tech conference', description: 'Look at PyCon / JSConf — apply for the student ticket.', targetMonth: month(2), category: 'Learning', status: 'Planned', completedAt: '' },
      { title: 'Summer internship', description: 'Land it, then plan the relocation.', targetMonth: month(5), category: 'Career', status: 'Planned', completedAt: '' },
      { title: 'Start a technical blog', description: '', targetMonth: '', category: 'Personal', status: 'Someday', completedAt: '' },
      { title: 'Learn Rust', description: '', targetMonth: '', category: 'Learning', status: 'Someday', completedAt: '' },
      { title: 'Set up personal finance tracker', description: '', targetMonth: month(-1), category: 'Finance', status: 'Completed', completedAt: addDays(-12) },
    ],
    goals: [
      { title: 'Land a summer internship', description: 'Target 3 final-round interviews.', targetDate: addDays(75), milestones: items(['Apply to 10 companies', true], ['Practice 15 LeetCode problems', true], ['Update LinkedIn & portfolio'], ['Do 2 mock interviews'], ['Get 2 referrals']), status: 'Active' },
      { title: 'Ship a portfolio-worthy project', description: '', targetDate: addDays(45), milestones: items(['Define scope & design', true], ['Build MVP'], ['Deploy & add analytics'], ['Write launch post']), status: 'Active' },
      { title: 'Build a consistent learning habit', description: '', targetDate: addDays(30), milestones: items(['Study 5 days/week for 4 weeks'], ['Finish 2 courses'], ['Weekly review every Sunday']), status: 'Active' },
    ],
    reminders: [
      { title: 'Send thank-you email to Stripe interviewers', date: addDays(1), done: false, notes: '' },
      { title: 'Renew student GitHub Pack', date: addDays(5), done: false, notes: '' },
      { title: 'Book AWS exam slot', date: addDays(3), done: false, notes: '' },
    ],
  };
}
