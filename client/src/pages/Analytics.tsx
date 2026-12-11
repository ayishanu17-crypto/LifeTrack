import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { OPP_STATUSES, OPP_TYPES } from '../lib/types';
import { cn, pct } from '../lib/utils';
import { EmptyState, PageHeader, PageSkeleton } from '../components/ui';

const COLORS = ['#4f5ba8', '#6d7bd6', '#8b9bf0', '#a78bfa', '#f59e0b', '#fb923c', '#10b981', '#f43f5e'];
const tip = { contentStyle: { background: 'rgb(var(--card))', border: '1px solid rgb(var(--line))', borderRadius: 12, fontSize: 12, boxShadow: '0 8px 24px rgb(0 0 0 / .12)' }, cursor: { fill: 'rgb(var(--ink) / .05)' } };
const axis = { stroke: 'rgb(var(--muted))', fontSize: 11, tickLine: false, axisLine: false } as const;

function Panel({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('card p-5', className)}>
      <h2 className="text-sm font-bold">{title}</h2>
      {sub && <p className="mb-3 text-xs text-muted">{sub}</p>}
      <div className={sub ? '' : 'mt-3'}>{children}</div>
    </section>
  );
}

export default function Analytics() {
  const d = useData();
  const { openQuickAdd } = useUI();

  const funnel = useMemo(() => {
    const count = (s: string) => d.opportunities.filter((o) => o.status === s).length;
    // "reached" = this stage or any later non-rejected stage; Rejected sits outside the happy path
    const order = ['Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected'];
    const reached = order.map((s, i) => ({ stage: s, n: d.opportunities.filter((o) => order.indexOf(o.status) >= i || (o.status === 'Rejected' && i === 0 && !!o.dateApplied)).length }));
    const rows = reached.map((r, i) => ({ ...r, rate: i === 0 ? 100 : reached[i - 1].n ? Math.round((r.n / reached[i - 1].n) * 100) : 0 }));
    return { rows, interested: count('Interested'), rejected: count('Rejected') };
  }, [d.opportunities]);

  const checklist = useMemo(() => {
    const sets = [
      { name: 'Applications', items: d.opportunities.flatMap((o) => o.tasks) },
      { name: 'Learning', items: d.learning.flatMap((l) => l.modules) },
      { name: 'Goals', items: d.goals.flatMap((g) => g.milestones) },
    ];
    const rows = sets.map((s) => ({ name: s.name, done: s.items.filter((i) => i.done).length, todo: s.items.filter((i) => !i.done).length }));
    const done = rows.reduce((a, r) => a + r.done, 0);
    const total = done + rows.reduce((a, r) => a + r.todo, 0);
    return { rows, done, total, ratio: total ? Math.round((done / total) * 100) : 0 };
  }, [d.opportunities, d.learning, d.goals]);

  const learning = useMemo(() => d.learning.map((l) => ({ name: l.name.length > 22 ? l.name.slice(0, 21) + '…' : l.name, progress: l.progress })), [d.learning]);
  const byType = useMemo(() => OPP_TYPES.map((t) => ({ name: t, value: d.opportunities.filter((o) => o.type === t).length })).filter((x) => x.value > 0), [d.opportunities]);
  const statusMix = useMemo(() => OPP_STATUSES.map((s) => ({ name: s, value: d.opportunities.filter((o) => o.status === s).length })).filter((x) => x.value > 0), [d.opportunities]);

  if (d.loading) return <PageSkeleton />;
  if (!d.opportunities.length && !d.learning.length && !d.goals.length)
    return (<><PageHeader title="Analytics" /><EmptyState icon={BarChart3} title="Not enough data yet" hint="Add a few opportunities, courses or goals and your trends will appear here." action={<button className="btn-primary" onClick={() => openQuickAdd()}>Quick add</button>} /></>);

  const applied = funnel.rows[0].n;
  const offerRate = applied ? Math.round((funnel.rows[4].n / applied) * 100) : 0;
  const avgLearning = d.learning.length ? Math.round(d.learning.reduce((s, l) => s + l.progress, 0) / d.learning.length) : 0;

  return (
    <>
      <PageHeader title="Analytics" subtitle="How your effort is converting into outcomes" />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Applications sent', applied],
          ['Offer rate', `${offerRate}%`],
          ['Checklist completion', `${checklist.ratio}%`],
          ['Avg. course progress', `${avgLearning}%`],
        ].map(([l, v]) => (
          <div key={l} className="card p-4"><p className="text-3xl font-extrabold tracking-tight">{v}</p><p className="text-xs font-semibold text-muted">{l}</p></div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Application funnel" sub={`${funnel.interested} still interested · ${funnel.rejected} rejected`}>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={funnel.rows} layout="vertical" margin={{ left: 8, right: 36 }}>
                <CartesianGrid horizontal={false} stroke="rgb(var(--line))" />
                <XAxis type="number" {...axis} allowDecimals={false} />
                <YAxis type="category" dataKey="stage" width={84} {...axis} />
                <Tooltip {...tip} formatter={(v: number, _n, p: any) => [`${v} (${p.payload.rate}% of previous stage)`, 'Reached']} />
                <Bar dataKey="n" radius={[0, 8, 8, 0]} label={{ position: 'right', fontSize: 11, fill: 'rgb(var(--muted))' }}>
                  {funnel.rows.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {funnel.rows.slice(1).map((r, i) => <span key={r.stage} className="chip bg-ink/[0.06] text-muted">{funnel.rows[i].stage} → {r.stage}: <b className="text-ink">{r.rate}%</b></span>)}
          </div>
        </Panel>

        <Panel title="Checklist completion" sub={`${checklist.done} of ${checklist.total} steps done across everything`}>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={checklist.rows} margin={{ left: -16 }}>
                <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
                <XAxis dataKey="name" {...axis} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip {...tip} />
                <Bar dataKey="done" name="Done" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="todo" name="To do" stackId="a" fill="rgb(var(--muted) / .35)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Learning progress" sub="Percent complete per course">
          <div className="h-64">
            {learning.length ? (
              <ResponsiveContainer>
                <BarChart data={learning} layout="vertical" margin={{ left: 8, right: 28 }}>
                  <CartesianGrid horizontal={false} stroke="rgb(var(--line))" />
                  <XAxis type="number" domain={[0, 100]} {...axis} unit="%" />
                  <YAxis type="category" dataKey="name" width={130} {...axis} />
                  <Tooltip {...tip} formatter={(v: number) => [`${v}%`, 'Progress']} />
                  <Bar dataKey="progress" radius={[0, 8, 8, 0]}>{learning.map((l, i) => <Cell key={i} fill={l.progress === 100 ? '#10b981' : '#4f5ba8'} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="py-20 text-center text-sm text-muted">No courses yet.</p>}
          </div>
        </Panel>

        <Panel title="Pipeline mix" sub="Where each opportunity sits, and what kinds you chase">
          <div className="grid h-64 grid-cols-2">
            {[statusMix, byType].map((data, k) => (
              <div key={k} className="relative">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="82%" paddingAngle={2} stroke="none">
                      {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip {...tip} />
                  </PieChart>
                </ResponsiveContainer>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-[11px] font-bold uppercase tracking-wide text-muted">{k === 0 ? 'By status' : 'By type'}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
