import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { RejectionAnswer, RejectionProblem, RejectionStudent, rejectionMode, rejectionTutorHint } from './review/v0';
import { simpleMathMode } from './review/v1';
import { designCycle2Mode } from './review/v2';
import { codingQuestions, codingV3Mode } from './review/v3';
import { V3DialogReview, type FocusFeedbackTarget, type V3FeedbackEntry } from './V3DialogReview';
import { sampleReports, type SampleReport } from './reportData';
import { ConversationReportView } from './ConversationReportView';

type View = 'dialog' | 'dashboard' | 'conversations' | 'problems' | 'awaiting' | 'resolution' | 'pipeline' | 'report';
type ReviewMode = keyof typeof reviewModes;
type Navigate = (view: View) => void;
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
const bold = 'font-bold';
const panel = 'rounded-xl border border-[#d9e2ef] bg-white';
const topics = [
  { name: 'Probability & Rejection Sampling', count: 68, color: '#0b5bd3', text: 'text-[#0b5bd3]' },
  { name: 'Calculus & Limits', count: 44, color: '#10b981', text: 'text-emerald-700' },
  { name: 'Markov Chains', count: 30, color: '#f59e0b', text: 'text-amber-700' },
];
const total = topics.reduce((sum, topic) => sum + topic.count, 0);
const counts = { flagged: 31, resolved: 26, pending: 5, target: 150, weekly: 18, weeklyTarget: 20 };
const percent = (a: number, b: number) => (Math.floor(a / b * 1000) / 10).toFixed(1);
const reports = [
  { id: '000', date: 'Nov 14', topic: 'Rejection Sampling (Cauchy)', quote: 'You should not have claimed polynomial dominates exponential.', status: 'Fixed in prompt update (v2.4.1 • Nov 16)', view: 'resolution', tone: 'green' },
  { id: '001', date: 'Nov 11', topic: 'Bayesian Credible Intervals', quote: 'You should have distinguished confidence vs credible intervals.', status: 'Fixed in prompt update (v2.4.0 • Nov 12)', view: 'resolution', tone: 'green' },
  { id: '002', date: 'Nov 16', topic: 'Markov Chains Stationary Dist.', quote: 'You should not have skipped eigenvector normalization step.', status: 'Under Review', view: 'pipeline', tone: 'amber' },
  { id: '003', date: 'Nov 17', topic: 'Rejection Sampling (Limits)', quote: 'You should not have inverted the ratio limit condition.', status: 'Not yet seen (Submitted today)', view: 'awaiting', tone: 'slate' },
] as const;
const firstFeedbackReportNumber = 8;
const reportRow = 'flex min-h-[52px] w-full flex-wrap items-center justify-between gap-3 border border-[#e8ecf2] px-3 py-3 text-left xl:flex-nowrap';
const audits = [
  ['4429', '892', 'Rejection Sampling (Cauchy)', '6.2', 'Flagged: Math Hallucination', 'Prompt Patched (v2.4.1)', 'red', 'green'],
  ['4428', '314', "L'Hopital Rule Indeterminate", '3.9', 'Approved: Optimal Socratic Hint', 'Session Verified', 'green', 'slate'],
  ['4425', '108', 'Markov Chains Stationary Dist.', '5.4', 'Flagged: Unnormalized Eigenvector', 'In Review (Cedric)', 'amber', 'amber'],
  ['4421', '645', 'Bayesian Credible Intervals', '4.1', 'Flagged: Confidence vs Credible', 'Prompt Patched (v2.4.0)', 'red', 'green'],
  ['4418', '229', 'Rejection Sampling Envelope', '4.5', 'Approved: High Pedagogical Value', 'Session Verified', 'green', 'slate'],
];
const issues = [
  ['000', 'Math Hallucination', 'Rejection Sampling', 'Claimed polynomial dominates exponential', 'Prompt Rule 14 Patched'],
  ['001', 'Math Hallucination', 'Bayesian Intervals', 'Confused confidence vs credible interval', 'Prompt Rule 09 Patched'],
  ['002', 'Logic Omission', 'Markov Chains', 'Skipped eigenvector normalization step', 'Under Review'],
  ['004', 'Socratic Slip', "L'Hopital Rule", 'Revealed derivative answer prematurely', 'Prompt Rule 04 Patched'],
];
const queue = [
  ['002', 'Markov Stationary Dist.', 'Skipped eigenvector normalization step', 'Cedric Faas', 'Drafting Benchmark', 'blue'],
  ['003', 'Rejection Sampling Limits', 'Inverted the ratio limit condition', 'Cedric Faas', 'Active Triage', 'amber'],
  ['005', 'Taylor Polynomial Remainder', 'Lagrange bound sign ambiguity', 'Prof. Anna Feit', 'Writing Test Case', 'blue'],
  ['006', 'Cauchy Integral Formula', 'Missed orientation of closed contour', 'Cedric Faas', 'Queued for Deploy', 'green'],
  ['007', 'Hypothesis Testing P-Value', 'Misstated null hypothesis rejection rule', 'Prof. Anna Feit', 'Writing Test Case', 'blue'],
];
const tones: Record<string, string> = {
  green: 'bg-[#ecfdf5] text-[#065f46]', amber: 'bg-[#fffbeb] text-[#92400e]',
  blue: 'bg-[#eef4fd] text-[#0b5bd3]', red: 'bg-[#fef2f2] text-[#b91c1c]', slate: 'bg-[#f1f5f9] text-[#475569]',
};
function Badge({ children, tone = 'green' }: { children: ReactNode; tone?: string }) {
  return <span className={`${bold} ${tones[tone]} inline-block rounded-full px-3 py-1 text-xs leading-4`}>{children}</span>;
}
function Surface({ children, asset, className = '' }: { children: ReactNode; asset?: string; className?: string }) {
  return <section className={`${asset ? 'bg-[length:100%_100%] bg-no-repeat' : panel} min-w-0 ${className}`} style={asset ? { backgroundImage: `url(/assets/${asset}.svg)` } : undefined}>{children}</section>;
}
function Heading({ children, sub }: { children: ReactNode; sub?: string }) {
  return <div><h2 className={`${bold} text-base leading-6`}>{children}</h2>{sub && <p className="text-sm text-slate-600">{sub}</p>}</div>;
}
function Back({ go, primary = false }: { go: Navigate; primary?: boolean }) {
  return <button onClick={() => go('dashboard')} className={`${focus} ${bold} min-h-11 cursor-pointer rounded-md px-5 text-sm ${primary ? 'bg-[#0b5bd3] text-white hover:bg-blue-800' : 'border border-[#cbd7e7] bg-[#f1f5f9] text-[#0b5bd3] hover:bg-blue-50'}`}>← Back to Dashboard</button>;
}
function Stats({ items }: { items: { label: string; value: ReactNode; note: string; color?: string; noteColor?: string }[] }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((item, i) =>
    <Surface key={item.label} asset={i === 3 ? '968e6' : 'c2232'} className="px-5 py-4">
      <p className={`${bold} text-sm text-slate-600`}>{item.label}</p>
      <div className={`${bold} my-1 text-[28px] leading-9 ${item.color || ''}`}>{item.value}</div>
      <p className={`text-sm ${item.noteColor || 'text-slate-600'}`}>{item.note}</p>
    </Surface>)}</div>;
}
function countRecentFeedback(entries: FeedbackEntry[]) {
  const now = Date.now();
  return entries.filter(entry => {
    const age = now - new Date(entry.createdAt).getTime();
    return entry.kind === 'feedback' && age >= 0 && age < 7 * 24 * 60 * 60 * 1000;
  }).length;
}

function V3Dashboard({
  entries,
  onOpenReport,
  onOpenFeedback,
  onResetAll,
}: {
  entries: FeedbackEntry[];
  onOpenReport: (report: SampleReport) => void;
  onOpenFeedback: (id: string, entry: FeedbackEntry) => void;
  onResetAll: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'fixed' | 'pending'>('all');
  const feedbackReports = entries
    .filter(entry => entry.kind === 'feedback')
    .map((entry, index) => ({ ...entry, id: String(firstFeedbackReportNumber + index).padStart(3, '0') }))
    .reverse();
  const weeklyCount = countRecentFeedback(entries);
  const fixedCount = sampleReports.filter(r => r.bucket === 'fixed').length;
  const pendingCount = sampleReports.filter(r => r.bucket === 'pending').length + feedbackReports.length;
  const totalSubmitted = sampleReports.length + feedbackReports.length;
  const cards: { id: 'all' | 'fixed' | 'pending'; title: string; value: number; note: string; accent: string }[] = [
    { id: 'all', title: 'Submitted Feedback', value: totalSubmitted, note: 'All reports you sent', accent: 'text-slate-900' },
    { id: 'fixed', title: 'Fixed AI Response', value: fixedCount, note: 'Updated in tutor prompt', accent: 'text-emerald-700' },
    { id: 'pending', title: 'In Review', value: pendingCount, note: 'Waiting for engineering update', accent: 'text-amber-700' },
  ];
  const visibleReports = sampleReports.filter(r => filter === 'all' || r.bucket === filter);

  return <main className="mx-auto min-w-0 max-w-5xl flex-1 space-y-5 px-5 py-6 lg:px-8">
    <div>
      <h1 className={`${bold} text-xl`}>My Oversight Impact</h1>
      <p className="mt-1 text-sm text-slate-600">Track what happened to your feedback and how it improved the AI tutor.</p>
    </div>

    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(card => {
        const active = filter === card.id;
        return <button
          key={card.id}
          type="button"
          onClick={() => setFilter(card.id)}
          className={`${panel} ${focus} flex cursor-pointer flex-col gap-1 px-5 py-4 text-left transition ${active ? 'border-[#0b5bd3] ring-1 ring-[#0b5bd3]' : 'hover:border-blue-400'}`}
        >
          <span className="text-sm font-semibold text-slate-600">{card.title}</span>
          <span className={`${bold} text-3xl leading-9 ${card.accent}`}>{card.value}</span>
          <span className="text-xs text-slate-600">{card.note}</span>
        </button>;
      })}
    </div>

    <Surface className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0 flex-1">
        <p className={`${bold} text-sm`}>Weekly Feedback Goal: {weeklyCount} / 10 submitted</p>
        <div role="progressbar" aria-label="Weekly feedback submitted" aria-valuenow={Math.min(weeklyCount, 10)} aria-valuemin={0} aria-valuemax={10} className="mt-2 h-2 w-full max-w-md rounded-full bg-slate-200">
          <div className="h-2 rounded-full bg-[#059669]" style={{ width: `${Math.min(100, weeklyCount / 10 * 100)}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-600">{weeklyCount >= 10 ? '✓ Weekly goal complete' : `${10 - weeklyCount} left this week`}</span>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onResetAll}
            className={`${focus} cursor-pointer rounded-md border border-[#d9e2ef] bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900`}
          >
            Reset demo
          </button>
        )}
      </div>
    </Surface>

    <Surface className="space-y-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading sub="Click any item to jump straight to that conversation and see the exact feedback or fix">Your Feedback &amp; Outcomes</Heading>
        <div className="flex gap-1.5">
          {([['all', 'All'], ['fixed', 'Fixed'], ['pending', 'In Review']] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`${focus} cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ${filter === key ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter !== 'fixed' && feedbackReports.map(report => <button
        key={report.id}
        type="button"
        onClick={() => onOpenFeedback(`RPT-${report.id}`, report)}
        className={`${focus} ${reportRow} cursor-pointer rounded-lg transition hover:border-blue-400 hover:bg-blue-50/70`}
      >
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-xs font-semibold text-slate-600">
            {report.topic || 'Dialogue Review'} • #RPT-{report.id} • <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</time>
            {report.rating ? ` • ${report.rating === 'like' ? '👍 Like' : '👎 Dislike'}` : ''}
            {report.voiceDuration ? ` • Voice (${Math.floor(report.voiceDuration / 60)}:${String(Math.floor(report.voiceDuration % 60)).padStart(2, '0')})` : ''}
          </p>
          {report.targetQuote && <p className="text-xs italic text-slate-500">{report.targetType === 'phrase' ? 'Selected phrase: ' : 'Target: '}"{report.targetQuote.length > 90 ? `${report.targetQuote.slice(0, 90)}…` : report.targetQuote}"</p>}
          <p className="whitespace-pre-wrap break-words text-slate-900">"{report.text}"</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Badge tone="slate">Submitted</Badge>
          <span className="text-xs font-semibold text-[#0b5bd3]">View in chat →</span>
        </div>
      </button>)}

      {visibleReports.map(report => <button key={report.id} type="button" onClick={() => onOpenReport(report)} className={`${focus} ${reportRow} cursor-pointer rounded-lg transition hover:border-blue-400 hover:bg-blue-50/70`}>
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-xs font-semibold text-slate-600">{report.topic} • #RPT-{report.id} • {report.date}</p>
          <p className="text-slate-900">"{report.quote}"</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Badge tone={report.tone}>{report.status}</Badge>
          <span className="text-xs font-semibold text-[#0b5bd3]">{report.bucket === 'fixed' ? 'See fix →' : 'View in chat →'}</span>
        </div>
      </button>)}
    </Surface>
  </main>;
}

function ImpactDashboard({ entries }: { entries: FeedbackEntry[] }) {
  const [filter, setFilter] = useState<'All' | 'Fixed' | 'In Review'>('All');
  const weekly = countRecentFeedback(entries);
  const submitted = entries.filter(entry => entry.kind === 'feedback');
  const history = submitted.map((entry, index) => ({
      id: String(firstFeedbackReportNumber + index).padStart(3, '0'),
      date: new Date(entry.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      topic: entry.topic || 'Feedback',
      quote: entry.text,
      status: entry.status ?? 'Submitted',
  })).reverse();
  const examples = reports.filter(report => report.id === '000' || report.id === '002').map(report => ({
    ...report,
    status: report.tone === 'green' ? 'Fixed' : 'In Review',
    example: true,
  }));
  const allReports = [...history.map(report => ({ ...report, example: false })), ...examples];
  const weeklyWithSamples = weekly + examples.length;
  const visible = allReports.filter(report => filter === 'All' || report.status === filter);
  const fixed = allReports.filter(report => report.status === 'Fixed');
  const inReview = allReports.filter(report => report.status === 'In Review');
  const metrics = [
    { label: 'Submitted Feedback', value: allReports.length, color: 'text-slate-900', note: 'All reports you sent' },
    { label: 'Fixed in AI', value: fixed.length, color: 'text-emerald-700', note: 'Updated in tutor prompt' },
    { label: 'In Review', value: inReview.length, color: 'text-amber-700', note: 'Waiting for engineering update' },
  ];

  return <main className="min-h-full space-y-4 bg-[#f4f6f9] px-4 py-6 lg:px-6">
    <header>
      <h1 className="text-xl font-bold">My Oversight Impact</h1>
      <p className="mt-1 text-slate-600">Track your feedback and its outcomes.</p>
    </header>
    <div className="grid gap-4 sm:grid-cols-3">
      {metrics.map((metric, index) => <Surface key={metric.label} className={`space-y-2 px-5 py-4 ${index === 0 ? 'border-[#0b5bd3]' : ''}`}>
        <h2 className="font-semibold text-slate-600">{metric.label}</h2>
        <p className={`text-3xl font-bold ${metric.color}`}>{metric.value}</p>
        <p className="text-slate-600">{metric.note}</p>
      </Surface>)}
    </div>
    <Surface className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="w-full max-w-[480px] space-y-2 sm:w-1/2">
        <Heading>Weekly Feedback Goal: {weeklyWithSamples} / 5 submitted</Heading>
        <progress aria-label="Weekly Feedback Goal including sample submissions" value={Math.min(weeklyWithSamples, 5)} max={5} className="block h-2.5 w-full accent-[#059669]" />
      </div>
      <p className="font-semibold text-slate-600">{weeklyWithSamples >= 5 ? 'Goal met' : `${5 - weeklyWithSamples} left this week`}</p>
    </Surface>
    <Surface className="space-y-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading sub="Open a report to see its status.">Submitted Feedback</Heading>
        <div role="group" aria-label="Filter feedback by status" className="flex gap-1">
          {(['All', 'Fixed', 'In Review'] as const).map(option => <button key={option} type="button" aria-pressed={option === filter} onClick={() => setFilter(option)} className={`${focus} min-h-11 rounded-md px-3 font-semibold ${option === filter ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-50'}`}>{option}</button>)}
        </div>
      </div>
      {visible.length === 0 && <p className="text-slate-600">{filter === 'All' ? 'Feedback you submit in Dialog Review will appear here.' : 'No reports have this status.'}</p>}
      {visible.map(report => <details key={report.id} className="group rounded-lg border border-[#e8ecf2]">
        <summary className={`${focus} flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 hover:bg-blue-50 [&::-webkit-details-marker]:hidden`}>
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-600">{report.topic} • #RPT-{report.id} • {report.date}{report.example && ' • Sample data'}</p>
            <p className="whitespace-pre-wrap break-words">"{report.quote}"</p>
          </div>
          <span className="flex shrink-0 items-center gap-2">
            <Badge tone={report.status === 'Fixed' ? 'green' : report.status === 'In Review' ? 'amber' : 'slate'}>{report.status}</Badge>
            <span aria-hidden="true" className="rotate-90 group-open:-rotate-90"><ReviewIcon asset="63e35" small /></span>
          </span>
        </summary>
        <div className="space-y-2 rounded-b-lg border-t border-[#e8ecf2] bg-[#f8fafc] px-4 py-3 text-slate-600">
          <p className="font-semibold">Feedback outcome</p>
          <p>{report.status === 'Fixed' ? 'The tutor prompt was updated.' : report.status === 'In Review' ? 'This report is being evaluated.' : 'Feedback was recorded in this browser.'}</p>
        </div>
      </details>)}
    </Surface>
  </main>;
}

function Dashboard({ go, entries }: { go: Navigate; entries: FeedbackEntry[] }) {
  const feedbackReports = entries
    .filter(entry => entry.kind === 'feedback')
    .map((entry, index) => ({ ...entry, id: String(firstFeedbackReportNumber + index).padStart(3, '0') }))
    .reverse();
  const cards: { title: string; value: number; note: string; view: View }[] = [
    { title: 'Conversations Reviewed', value: total, note: `+18 this week (${percent(total, counts.target)}% of goal)`, view: 'conversations' },
    { title: 'Problems Flagged', value: counts.flagged, note: `${percent(counts.flagged, total)}% flag rate across sessions`, view: 'problems' },
    { title: 'Issues Addressed in AI', value: counts.resolved, note: `${percent(counts.resolved, counts.flagged)}% resolved in model updates`, view: 'resolution' },
    { title: 'Awaiting Engineering Review', value: queue.length, note: 'Avg turnaround: 1.8 days', view: 'awaiting' },
  ];
  return <main className="min-w-0 flex-1 space-y-5 bg-[#f4f6f9] px-5 py-6 lg:px-8">
        <h1 className={`${bold} min-h-9 text-xl`}>Oversight Activity & Closed-Loop Outcomes (Semester Winter 26/27)</h1>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(card => <button key={card.title} onClick={() => go(card.view)} className={`${panel} ${focus} flex min-h-[120px] cursor-pointer flex-col gap-1.5 px-[18px] py-3.5 text-left transition hover:border-blue-500 hover:shadow-sm`}>
            <div className="flex w-full flex-wrap items-start justify-between gap-x-2 gap-y-1"><span className="font-semibold text-sm text-slate-600">{card.title}</span><span className={`${bold} text-xs text-slate-600`}>SAMPLE DATA</span></div>
            <span className={`${bold} text-[28px] leading-8`}>{card.value}</span><span className="font-medium text-sm text-emerald-700">{card.note}</span>
          </button>)}
        </div>
        <Surface className="flex min-h-[68px] flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0"><p className={`${bold} text-sm`}>Weekly Oversight Progress • Week 7 of 12 (18/20 reviews complete)</p>
            <div role="progressbar" aria-label="Weekly reviews completed" aria-valuenow={counts.weekly} aria-valuemin={0} aria-valuemax={counts.weeklyTarget} className="mt-1 h-2 w-full max-w-[480px] rounded-full bg-slate-200"><div className="h-2 rounded-full bg-[#059669]" style={{ width: `${counts.weekly / counts.weeklyTarget * 100}%` }} /></div>
          </div><p className={`${bold} text-xs text-emerald-700`}>✓ 5/5 Normative Feedback Submitted (Quota Met)</p>
        </Surface>
        <Surface className="min-h-[380px] space-y-3 px-5 py-4">
          <Heading>Submitted Feedback</Heading>
          {feedbackReports.map(report => <div key={report.id} className={reportRow}>
            <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className={`${bold} shrink-0`}>#RPT-{report.id} (<time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</time>)</span>
              {report.topic && <span className="font-medium text-slate-600">{report.topic}</span>}
              <span className="min-w-0 whitespace-pre-wrap break-words">"{report.text}"</span>
            </div>
            <span className="shrink-0"><Badge tone="slate">Not yet seen</Badge></span>
          </div>)}
          {reports.map(report => <button key={report.id} onClick={() => go(report.view)} className={`${focus} ${reportRow} cursor-pointer hover:bg-blue-50`}>
            <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-sm"><span className={`${bold} shrink-0`}>#RPT-{report.id} ({report.date})</span><span className="font-medium text-slate-600">{report.topic}</span><span>"{report.quote}"</span></div>
            <span className="shrink-0"><Badge tone={report.tone}>{report.status}</Badge></span>
          </button>)}
        </Surface>
      </main>;
}
const titles: Record<Exclude<View, 'dashboard' | 'dialog' | 'report'>, string> = {
  conversations: 'In-Detail: Conversations Reviewed (142 Sessions)',
  problems: 'In-Detail: Problems Flagged (31 Diagnosed Errors)',
  awaiting: 'In-Detail: Awaiting Engineering Review (5 Pending Items)',
  resolution: 'Report #RPT-000 Resolution Detail',
  pipeline: 'Report #RPT-002 Review Pipeline',
};
function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[900px] border-collapse text-left text-sm"><thead><tr className="border-y border-[#dbe3ef]">{headers.map(h => <th key={h} className={`${bold} py-2 pr-4 text-xs text-slate-600`}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function Cell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`border-b border-[#eef2f6] py-3 pr-4 ${className}`}>{children}</td>;
}
function Footer({ go, children }: { go: Navigate; children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#dbe3ef] pt-5"><p className="text-sm text-slate-600">{children}</p><Back go={go} primary /></div>;
}
function Registry({ view, go }: { view: 'conversations' | 'problems' | 'awaiting'; go: Navigate }) {
  return <div className="space-y-4">
    <Stats items={view === 'conversations' ? [
      { label: 'Total Sessions Reviewed', value: total, note: `${percent(total, counts.target)}% of semester target (150)`, noteColor: 'text-emerald-700' },
      { label: 'Avg Human Oversight Time', value: <>4.8 <small className="text-base text-slate-600">min</small></>, note: 'Per dialogue audit & critique' },
      { label: 'Unique Students Reached', value: '58', note: `Across ${topics.length} exercise cohorts`, noteColor: 'text-[#0b5bd3]' },
      { label: 'Tutor Interventions', value: <>31 <small className="text-base text-slate-600">flags</small></>, note: `${percent(counts.flagged, total)}% intervention rate`, noteColor: 'text-amber-700' },
    ] : view === 'problems' ? [
      { label: 'Total Flagged Errors', value: counts.flagged, note: `From ${total} reviewed dialogues`, color: 'text-red-600' },
      { label: 'Closed-Loop Resolution Rate', value: `${percent(counts.resolved, counts.flagged)}%`, note: `${counts.resolved} merged into system prompt`, color: 'text-emerald-700', noteColor: 'text-emerald-700' },
      { label: 'Engineering Acceptance SLA', value: '100%', note: '0 false positives flagged', noteColor: 'text-[#0b5bd3]' },
      { label: 'Active Triage Queue', value: <>5 <small className="text-base text-slate-600">pending</small></>, note: '1.8 day turnaround', color: 'text-amber-700', noteColor: 'text-amber-700' },
    ] : [
      { label: 'Pending Triage Tickets', value: queue.length, note: 'From your oversight queue', color: 'text-amber-700' },
      { label: 'Engineering SLA Target', value: <>&lt; 48 <small className="text-base text-slate-600">hours</small></>, note: 'Current average: 36.4h', noteColor: 'text-emerald-700' },
      { label: 'Assigned Reviewers', value: <span className="text-2xl">Cedric & Anna</span>, note: 'CIX Lab AI Engineers', noteColor: 'text-[#0b5bd3]' },
      { label: 'Next Production Release', value: <span className="text-2xl">Friday (v2.4.2)</span>, note: 'Automated prompt sync', color: 'text-[#0b5bd3]', noteColor: 'text-emerald-700' },
    ]} />
    {view === 'conversations' ? <Surface asset="3d070" className="p-5">
      <Heading sub="Breakdown of student dialogues reviewed by exercise module">Course Topic Distribution of Reviewed Conversations</Heading>
      <div role="img" aria-label="142 sessions: Probability 68, Calculus 44, Markov Chains 30" className="my-3 flex h-3.5 gap-1">{topics.map(t => <div key={t.name} className="rounded-full" style={{ flex: t.count, backgroundColor: t.color }} />)}</div>
      <div className="flex flex-wrap justify-between gap-3">{topics.map(t => <p key={t.name} className={`${bold} ${t.text} text-xs`}>■ {t.name}: {t.count} sessions ({(t.count / total * 100).toFixed(1)}%)</p>)}</div>
    </Surface> : view === 'problems' ? <Surface asset="ebf4f" className="p-5">
      <Heading sub="Categorization of tutor interventions according to AI tutor oversight framework">Error Taxonomy & Diagnostic Classification</Heading>
      <div className="mt-3 grid gap-4 lg:grid-cols-3">{[
        ['14', 'Math & Logic Hallucinations (45.2%)', 'Factually inverted bounds, invalid algebraic steps, limit contradictions.', '7c327', 'text-red-800'],
        ['7', 'Socratic Hinting Slips (22.6%)', 'Premature answer reveals, skipping student reflection questions.', 'c0552', 'text-amber-800'],
        ['5', 'Tone & Student Level (16.1%)', 'Graduate jargon confusing beginner students, unhelpful hints.', '2648a', 'text-blue-800'],
      ].map(([n, title, desc, asset, color]) => <Surface key={title} asset={asset} className={`p-4 ${color}`}><h3 className={`${bold} text-sm`}><span className="text-lg">{n}</span> {title}</h3><p className="mt-1 text-sm">{desc}</p></Surface>)}</div>
    </Surface> : <Surface asset="95264" className="p-5 text-blue-800"><h2 className={`${bold} text-sm`}>Closing the Causal Loop: Zero Feedback Lost</h2><p className="mt-1 text-sm">Every flagged conversation is tracked through an automated pipeline until a synthetic test case is merged and deployed.</p></Surface>}
    <Surface asset={view === 'conversations' ? '142ce' : view === 'problems' ? '458af' : '05afd'} className="min-h-[420px] p-5">
      <Heading sub={view === 'conversations' ? 'Last 5 student dialogue audits performed by tutor Riddhi Bhanushali' : undefined}>{view === 'conversations' ? 'Recent Conversation Oversight Audit Log' : view === 'problems' ? 'Flagged Issues Registry & Causal Trace' : `Active Engineering Triage Queue (${queue.length} Pending Items)`}</Heading>
      {view === 'conversations' ? <Table headers={['SESSION ID', 'STUDENT', 'EXERCISE MODULE', 'DURATION', 'OVERSIGHT ACTION', 'STATUS']}>{audits.map(r => <tr key={r[0]}>
        <Cell className={`${bold} text-[#0b5bd3]`}>#SES-{r[0]}</Cell><Cell>Student #{r[1]}</Cell><Cell className="text-slate-700">{r[2]}</Cell><Cell className="whitespace-nowrap text-slate-600">{r[3]} min</Cell><Cell className={`${bold} ${r[6] === 'red' ? 'text-red-700' : r[6] === 'green' ? 'text-emerald-700' : 'text-amber-700'}`}>{r[4]}</Cell><Cell><Badge tone={r[7]}>{r[5]}</Badge></Cell>
      </tr>)}</Table> : view === 'problems' ? <Table headers={['REPORT ID', 'CATEGORY', 'EXERCISE', 'NORMATIVE CRITIQUE', 'RESOLUTION']}>{issues.map(r => <tr key={r[0]}>
        <Cell><button className={`${focus} ${bold} min-h-11 cursor-pointer text-[#0b5bd3] hover:underline`} onClick={() => go(r[0] === '002' ? 'pipeline' : 'resolution')}>#RPT-{r[0]}</button></Cell><Cell><Badge tone={r[1] === 'Math Hallucination' ? 'red' : 'amber'}>{r[1]}</Badge></Cell><Cell className="text-slate-700">{r[2]}</Cell><Cell className="italic text-slate-600">"{r[3]}"</Cell><Cell><Badge tone={r[0] === '002' ? 'amber' : 'green'}>{r[4]}</Badge></Cell>
      </tr>)}</Table> : <Table headers={['TICKET ID', 'EXERCISE TOPIC', 'SUBMITTED FEEDBACK', 'ASSIGNEE', 'CURRENT STAGE']}>{queue.map(r => <tr key={r[0]}>
        <Cell><button onClick={() => go('pipeline')} className={`${focus} ${bold} min-h-11 cursor-pointer text-[#0b5bd3] hover:underline`}>#RPT-{r[0]}</button></Cell><Cell>{r[1]}</Cell><Cell className="italic text-slate-600">"{r[2]}"</Cell><Cell>{r[3]}</Cell><Cell><Badge tone={r[5]}>{r[4]}</Badge></Cell>
      </tr>)}</Table>}
      <Footer go={go}>{view === 'conversations' ? `Showing ${audits.length} of ${total} logged oversight sessions • Audited under CIX Study Protocol` : view === 'problems' ? `${counts.resolved} of ${counts.flagged} problems permanently prevented in production AI tutor` : `All ${queue.length} tickets guaranteed resolution before next week's exercise quota reset`}</Footer>
    </Surface>
  </div>;
}
function Note({ title, children, tone = 'slate', asset }: { title?: string; children: ReactNode; tone?: string; asset?: string }) {
  return <Surface asset={asset} className={`${asset ? '' : tones[tone]} space-y-2 rounded-lg p-4 text-sm leading-6`}>{title && <h3 className={bold}>{title}</h3>}{children}</Surface>;
}
function ReportDetail({ pipeline, go }: { pipeline: boolean; go: Navigate }) {
  return <div className={`grid items-stretch gap-4 lg:grid-cols-2 ${pipeline ? 'lg:grid-cols-[0.87fr_1fr]' : ''}`}>
    <Surface asset={pipeline ? 'f4b08' : '8efd9'} className="space-y-4 p-5">
      <Heading sub={pipeline ? 'Submitted Nov 16, 2026 at 14:10 • Status: Active Triage' : 'Captured on Nov 14, 2026 • Session with Student #ST-892'}>{pipeline ? '1. Reported AI Behavior & Feedback' : '1. Original Oversight Flag & Context'}</Heading>
      <Surface asset={pipeline ? '15bc8' : '63549'} className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <div><p className="mb-1 text-sm text-slate-600">{pipeline ? 'Exercise:' : 'Exercise Module:'}</p><p className={`${bold} text-sm`}>{pipeline ? 'Markov Chains Stationary Distribution' : 'Rejection Sampling (Cauchy Distribution)'}</p></div>
        <div><p className="mb-1 text-sm text-slate-600">{pipeline ? 'Priority Level:' : 'Error Severity:'}</p><p className={`${bold} text-sm ${pipeline ? 'text-amber-700' : 'text-red-600'}`}>{pipeline ? 'P1 - In Review' : 'High (Math Hallucination)'}</p></div>
      </Surface>
      <div><h3 className={`${bold} mb-2 text-sm text-slate-700`}>{pipeline ? 'Dialogue Context:' : 'Student Dialogue Snippet (Where AI Failed):'}</h3>
        <Note asset={pipeline ? '678e1' : 'de3ca'}>
          <p><strong className="text-slate-600">{pipeline ? 'Student Query:' : 'Student:'}</strong> "{pipeline ? 'I found an eigenvector [2, 1, 3], is that the stationary distribution?' : 'Why does the ratio M*g(x)/f(x) stay bounded if Cauchy tails are heavier?'}"</p>
          <p className={`${bold} text-red-600`}>AI Tutor ({pipeline ? 'Unchecked' : 'Erroneous'}):</p>
          <p className="text-red-800">"{pipeline ? 'Yes, exactly! Since πP = π, [2, 1, 3] is your stationary probability vector.' : 'Because for large x, polynomial growth x^2 dominates exponential growth e^(x^2).'}"</p>
          <p className="italic text-red-800">{pipeline ? '→ Error: Probabilities must sum to 1! Vector should be [2/6, 1/6, 3/6].' : '→ Factually false: exponential growth always dominates polynomial.'}</p>
        </Note>
      </div>
      <div><h3 className={`${bold} mb-2 text-sm ${pipeline ? 'text-amber-700' : 'text-[#0b5bd3]'}`}>{pipeline ? 'Your Normative Critique to Engineering:' : 'Your Submitted Normative Critique:'}</h3>
        <Note asset={pipeline ? 'e831d' : '7976d'}><p className={`italic ${pipeline ? 'text-amber-800' : 'text-blue-800'}`}>"{reports[pipeline ? 2 : 0].quote}"</p>
          <p className={pipeline ? 'text-amber-900' : 'text-blue-900'}>"{pipeline ? 'AI confirmed an unnormalized eigenvector as a probability vector without enforcing ∑π_i = 1.' : 'The tutor AI completely inverted asymptotic dominance, causing student confusion regarding rejection sampling envelope constants.'}"</p>
          {!pipeline && <p className={`${bold} text-xs text-blue-700`}>Submitted by: Riddhi Bhanushali • Nov 14, 11:22</p>}
        </Note>
      </div>
      <Note title={pipeline ? 'Oversight Tracking SLA' : 'Authority Anchor & Impact Summary'} asset={pipeline ? '865d2' : 'ff9e9'}>
        <ul className="space-y-1 text-slate-600">{(pipeline ? [
          '• Triage Target: Within 24 hours (Achieved: 3.3h)', '• Responsible Engineer: Cedric Faas', '• Proposed Fix: Injected post-condition check on probability vectors', '• Target Pipeline: Release candidate v2.4.2',
        ] : ["✓ Tutor's domain expertise confirmed by Course Lead.", '✓ Triage SLA: Reviewed in 4.2 hours by Cedric Faas.', '✓ System prompt patched & tested against 24 math queries.', '✓ Estimated 48 students protected from misconception.']).map(line => <li key={line}>{line}</li>)}</ul>
        <div className={`${pipeline ? 'bg-blue-50 text-blue-800' : 'bg-emerald-50 text-emerald-800'} mt-4 rounded-md px-3 py-2 text-sm`}>
          <p className={bold}>{pipeline ? 'Process Transparency Guarantee:' : 'Status: Fully Closed Causal Loop (Mastery Achieved)'}</p>
          {pipeline && <p>You will be notified once benchmark tests pass and patch is live.</p>}
        </div>
      </Note>
    </Surface>
    <Surface asset={pipeline ? '68412' : 'ca69f'} className="space-y-4 p-5">
      <Heading sub={pipeline ? 'Real-time status of bug conversion into prompt constraints' : 'Production Release v2.4.1 • Deployed Nov 16, 2026'}>{pipeline ? '2. Live Engineering Pipeline Progress' : '2. System Prompt Diff & AI Calibration Outcome'}</Heading>
      {pipeline ? <>
        <ol className="py-3">{[
          ['Report Submitted by Tutor', 'Completed: Nov 16, 14:10', 'Captured dialogue transcript, session ID #SES-4421, and normative critique.'],
          ['Triaged & Impact Verified', 'Completed: Nov 16, 17:30 (Cedric Faas)', 'Issue validated as recurring student misconception. Assigned to prompt iteration sprint.'],
          ['Drafting Benchmark Evaluation Test Case (Active)', 'In Progress: Cedric Faas • Updated 2 hours ago', 'Creating 18 synthetic test queries verifying normalization constraint: ∑π_i = 1.'],
          ['Scheduled Production Deployment', 'Target Release: Friday, Nov 21 (v2.4.2)', 'Automated deployment upon 100% benchmark test pass.'],
        ].map(([title, status, desc], i) => <li key={title} className="relative flex min-h-[100px] gap-4 pb-6 last:pb-0">
          {i < 3 && <span className={`absolute bottom-1 left-[15px] top-10 border-l-2 ${i === 0 ? 'border-emerald-500' : i === 1 ? 'border-blue-600' : 'border-dashed border-slate-300'}`} />}
          <span className={`${bold} flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${i < 2 ? 'bg-[#10b981] text-white' : i === 2 ? 'bg-[#0b5bd3] text-white' : 'bg-slate-200 text-slate-600'}`}>{i < 2 ? '✓' : i + 1}</span>
          <div className="min-w-0"><h3 className={`${bold} text-sm ${i === 2 ? 'text-[#0b5bd3]' : i === 3 ? 'text-slate-600' : ''}`}>{i + 1}. {title}</h3><p className={`${i < 2 ? 'text-emerald-700' : i === 2 ? 'text-blue-700' : 'text-slate-600'} mt-1 text-sm`}>{status}</p><p className="text-sm text-slate-600">{desc}</p></div>
        </li>)}</ol>
        <Note title="Engineering Feedback from Cedric Faas:" asset="0d7b1"><div className="space-y-2 text-amber-900"><p className="italic">"Great catch by Riddhi! The prompt was previously allowing students to terminate once any non-trivial eigenvector was found."</p><p>"We are adding a Socratic rule: if the student prints an unnormalized vector, the model must ask: 'What property must all probability vectors satisfy regarding their sum?'"</p><p className={`${bold} pt-2 text-xs text-amber-800`}>Updated: Nov 17, 10:45 AM • Lead AI Engineer</p></div></Note>
        <div className="grid pt-2"><Back go={go} primary /></div>
      </> : <>
        <Surface asset="919a9" className="space-y-3 rounded-lg p-5 text-sm text-slate-300">
          <p className="break-all border-b border-slate-700 pb-2 text-xs">FILE: /prompts/math_reasoning/asymptotic_guard.jinja</p>
          <p>@@ -42,7 +42,11 @@ [Module: Limit Verifier]</p>
          <p className="rounded bg-red-950/60 p-1 text-red-300">- Allow intuitive comparisons without formal asymptotic check.</p>
          <div className="rounded bg-emerald-950 p-1 text-emerald-300"><p>+ RULE 14 (Origin: Tutor RPT-000):</p><p>+ ALWAYS run SymPy limit evaluation before outputting dominance claims.</p></div>
          <p className="rounded bg-emerald-950 p-1 text-emerald-300">{'+ Assert: lim_{x->inf} (P(x) / e^{x}) = 0 for any polynomial P(x).'}</p>
          <p className="pt-2 text-xs">Prompt Hash: #8c92f1b • Auto-synced to production cluster</p>
        </Surface>
        <div><h3 className={`${bold} mb-2 text-sm text-emerald-800`}>Corrected Model Response (Re-tested with same student question):</h3>
          <Note asset="4780b"><div className="space-y-2 text-emerald-800"><p className={bold}>AI Tutor (Calibrated Post-Patch):</p><p className="italic">"Great question! Remember that Cauchy has heavy polynomial tails ~ 1/x^2, whereas Gaussian tails decay exponentially ~ e^(-x^2/2)."</p><p>"Because exponential decay dominates polynomial, the ratio f(x)/g(x) would blow up to infinity, which is why a Gaussian envelope cannot bound a Cauchy target."</p><p className={bold}>✓ Socratic tone preserved • Math formally verified</p></div></Note>
        </div>
        <Note title="Engineering Review Sign-Off" asset="b8cf7"><p className="text-slate-600">Reviewing Engineer: <strong className="text-slate-900">Cedric Faas (Lead AI Researcher)</strong></p><p className="text-slate-600">Benchmark Suite: <strong className="text-slate-900">24 Synthetic Calculus Tests (100% Passed)</strong></p><p className="text-slate-600">Deployment Version: <strong className="text-slate-900">TutorLLM v2.4.1 (Stable Release)</strong></p><div className="grid pt-4"><Back go={go} primary /></div></Note>
      </>}
    </Surface>
  </div>;
}
type FeedbackEntry = V3FeedbackEntry & { status?: 'Fixed' | 'In Review' };
const feedbackStorageKey = 'tutor-review-feedback-v3';

function loadFeedback(): FeedbackEntry[] {
  try {
    if (new URLSearchParams(window.location.search).has('reset')) {
      localStorage.removeItem('tutor-review-feedback');
      localStorage.removeItem(feedbackStorageKey);
      window.history.replaceState({}, '', window.location.pathname);
      return [];
    }
    const saved: unknown = JSON.parse(localStorage.getItem(feedbackStorageKey) || '[]');
    return Array.isArray(saved) ? saved.filter((item): item is FeedbackEntry =>
      !!item && typeof item.text === 'string' && typeof item.createdAt === 'string' &&
      (item.topic === undefined || typeof item.topic === 'string') &&
      (item.mode === undefined || item.mode === 'v0' || item.mode === 'v1' || item.mode === 'v2' || item.mode === 'v3') &&
      (item.targetMessageKey === undefined || typeof item.targetMessageKey === 'string') &&
      (item.rating === undefined || item.rating === 'like' || item.rating === 'dislike') &&
      (item.targetType === undefined || item.targetType === 'phrase' || item.targetType === 'response') &&
      (item.targetQuote === undefined || typeof item.targetQuote === 'string') &&
      (item.voiceDuration === undefined || typeof item.voiceDuration === 'number') &&
      (item.transcript === undefined || typeof item.transcript === 'string') &&
      (item.status === undefined || item.status === 'Fixed' || item.status === 'In Review') &&
      (item.kind === 'feedback' || item.kind === 'approved')) : [];
  } catch { return []; }
}

function ReviewIcon({ asset, small = false }: { asset: string; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <svg aria-hidden="true" viewBox="0 0 18 18" className={`${small ? 'h-3 w-3' : 'h-[18px] w-[18px]'} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.5"><path d={asset === 'b6b07' ? 'M3 9l4 4 8-8' : asset === 'd69c2' ? 'M2 8L16 2l-5 14-3-6-6-2zM8 10l8-8' : asset === '3aede' ? 'M4 11l5-5 5 5' : 'M6 3l6 6-6 6'} /></svg>
    : <img src={`/assets/${asset}.svg`} alt="" aria-hidden="true" width={small ? 12 : 18} height={small ? 12 : 18} className="shrink-0" onError={() => setFailed(true)} />;
}
const reviewModes = { v0: rejectionMode, v1: simpleMathMode, v2: designCycle2Mode, v3: codingV3Mode };

function AdminPanel({ onStart }: { onStart: (mode: ReviewMode) => void }) {
  return <main className="h-dvh overflow-y-auto bg-[#eff4fb] text-sm text-slate-900">
    <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-5 py-10 sm:px-8">
      <header className="mb-8 rounded-2xl bg-slate-900 px-6 py-8 text-white sm:px-10 sm:py-12">
        <h1 className="text-3xl font-bold sm:text-4xl">Admin Panel</h1>
        <p className="mt-3 text-base text-slate-300">Choose a mode to start the Human Oversight process.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.values(reviewModes).map(mode => <Surface key={mode.id} className="flex flex-col items-start gap-4 p-6">
        <Badge tone="blue">{mode.id}</Badge>
        <Heading sub={mode.description}>{mode.title}</Heading>
        <button type="button" onClick={() => onStart(mode.id)} className={`${focus} mt-auto min-h-11 cursor-pointer rounded-md bg-[#0b5bd3] px-4 font-bold text-white hover:bg-blue-800`}>Start {mode.id}</button>
        </Surface>)}
      </div>
    </div>
  </main>;
}

function DialogReview({ mode, entries, onSave }: { mode: ReviewMode; entries: FeedbackEntry[]; onSave: (entry: FeedbackEntry) => boolean }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [problemOpen, setProblemOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [notice, setNotice] = useState('');
  const [invalid, setInvalid] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const config = reviewModes[mode];
  const compactReview = mode === 'v2';
  const messageBox = 'w-full rounded-[15px] p-[18px] text-sm leading-[1.6] md:w-[84%]';
  const studentBox = messageBox + ' bg-[#087cfa] text-white';
  const tutorBox = messageBox + ' self-start bg-[#f7f8fa] text-[#5f6368]';
  const question = config.questions[questionIndex];
  const title = question?.title ?? rejectionMode.title;
  const weeklyCount = countRecentFeedback(entries);
  function save(kind: FeedbackEntry['kind']) {
    if (kind === 'feedback' && !feedback.trim()) {
      setInvalid(true);
      setNotice('Write your feedback before submitting.');
      input.current?.focus({ preventScroll: true });
      return;
    }
    const saved = onSave({ text: kind === 'feedback' ? feedback.trim() : 'No issue found in the AI response.', kind, createdAt: new Date().toISOString(), topic: question && 'topic' in question ? question.topic : title });
    setFeedback('');
    setInvalid(false);
    if (saved) {
      setNotice(kind === 'feedback' ? '' : 'Response marked as No Issue and saved locally.');
    } else {
      setNotice('Review recorded for this session only. Browser storage is unavailable.');
    }
  }
  return <main aria-label="Dialog Review" className={`grid min-w-0 bg-[#f7f8fa] ${compactReview ? "min-h-full lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_320px]" : "min-h-full xl:grid-cols-[minmax(0,1fr)_320px]"}`}>
    <div className={`min-w-0 px-4 md:px-6 2xl:px-14 ${compactReview ? "py-4 lg:flex lg:min-h-0 lg:flex-col" : "pt-6"}`}>
      <h1 className="sr-only">Dialog Review</h1>
      <article className={`mx-auto max-w-[960px] bg-white ${compactReview ? "w-full lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : ""}`}>
        {question && <div className="flex flex-wrap items-center gap-3 border-b border-[#e8eaed] px-5 py-3 lg:px-6">
          <label htmlFor="review-question" className="font-semibold">Math question</label>
          <select id="review-question" value={questionIndex} onChange={event => {
            setQuestionIndex(Number(event.target.value));
            setProblemOpen(true);
            setDetailsOpen(false);
          }} className={`${focus} min-h-11 rounded-md border border-[#d9dee6] bg-white px-3`}>
            {config.questions.map((item, index) => <option key={item.title} value={index}>{item.title}</option>)}
          </select>
        </div>}
        <section className="border-b-[3px] border-[#e8eaed] p-5 lg:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#5f6368]">{title}</h2>
              <div className="flex flex-wrap gap-1.5">{(question ? [
                ['MATH', 'bg-[#fff1d0] text-amber-800'], ['BEGINNER', 'bg-[#e8f7dc] text-green-800'],
              ] : [
                ['COHERE', 'bg-[#dceeff] text-blue-700'], ['MATH', 'bg-[#fff1d0] text-amber-800'],
                ['LEVEL 4', 'bg-[#e8f7dc] text-green-800'], ['MEDIUM', 'bg-[#fff1d0] text-amber-800'],
                ['CALCULUS', 'bg-[#ffe4f2] text-pink-800'],
              ]).map(([label, color]) => <span key={label} className={`${color} rounded-sm px-1.5 py-0.5 text-xs font-semibold`}>{label}</span>)}</div>
            </div>
            <button aria-label={problemOpen ? 'Collapse problem' : 'Expand problem'} aria-expanded={problemOpen} aria-controls="review-problem" onClick={() => setProblemOpen(!problemOpen)} className={`${focus} -mt-2 flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded text-slate-600`}>
              <span className={problemOpen ? '' : 'rotate-180'}><ReviewIcon asset="3aede" /></span>
            </button>
          </div>
          {problemOpen && <div id="review-problem" className="text-sm leading-6 text-[#5f6368]">
            {question ? <p className="whitespace-pre-line">{question.problem}</p> : <RejectionProblem />}
          </div>}
        </section>
        <section
          key={title}
          aria-label="Student and AI tutor conversation"
          tabIndex={question ? 0 : undefined}
          className={`flex flex-col items-end gap-5 p-5 lg:p-6 ${question ? `${focus} max-h-[60dvh] overflow-y-auto focus-visible:ring-inset ${compactReview ? "lg:min-h-0 lg:max-h-none lg:flex-1" : ""}` : ''}`}
        >
          {question && 'messages' in question ? question.messages.map((message, index) =>
            message.speaker === 'Student'
              ? <div key={index} aria-label="Student message" className={studentBox}>{message.text}</div>
              : <div key={index} aria-label="AI tutor message" className={compactReview ? tutorBox : 'w-full self-start rounded bg-[#f7f8fa] p-[18px] text-base leading-[1.55] text-[#5f6368] md:w-[84%]'}>{message.text}</div>,
          ) : <>
          <div aria-label="Student message" className={studentBox}>
            {question ? <p>{question.student}</p> : <RejectionStudent />}
          </div>
          <div aria-label="AI tutor message" className={compactReview ? tutorBox : 'w-full self-start rounded bg-[#f7f8fa] p-[18px] text-[#5f6368] md:w-[84%]'}>
            <p className={compactReview ? undefined : 'text-base leading-[1.55]'}>{question?.tutor ?? rejectionTutorHint}</p>
            <button onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen} aria-controls="model-details" className={`${focus} mt-3 flex min-h-11 w-full cursor-pointer items-center gap-2 border-t border-[#e8eaed] text-left`}>
              <span className={detailsOpen ? 'rotate-90' : ''}><ReviewIcon asset="63e35" small /></span><span className="bg-[#e8eaed] px-1.5 py-0.5 text-xs">model</span><span className="text-sm font-bold">{detailsOpen ? 'Hide Details' : 'View Details'}</span>
            </button>
            {detailsOpen && <div id="model-details" className="space-y-1 border-t border-[#e8eaed] pt-3 text-sm"><p><strong>Response type:</strong> Socratic hint</p><p><strong>Exercise:</strong> {title}</p><p>Sample conversation for tutor oversight. Review this response using the feedback panel.</p></div>}
          </div>
          <div aria-label="Student calculation" className={compactReview ? studentBox + ' space-y-3' : 'w-full space-y-3 rounded-[15px] bg-[#087cfa] p-[18px] text-sm leading-[1.55] text-white md:w-[84%]'}>
            {question ? <p>{question.answer}</p> : <RejectionAnswer />}
          </div>
          {question?.followUps.map(([tutor, student]) => <div key={tutor} className="flex w-full flex-col items-end gap-5">
            <div aria-label="AI tutor message" className={compactReview ? tutorBox : 'w-full self-start rounded bg-[#f7f8fa] p-[18px] text-base leading-[1.55] text-[#5f6368] md:w-[84%]'}>{tutor}</div>
            {student && <div aria-label="Student message" className={studentBox}>{student}</div>}
          </div>)}
          </>}
        </section>
      </article>
    </div>
    <aside aria-label="AI response feedback" className={`min-w-0 border-[#e8eaed] ${compactReview ? "order-first space-y-3 border-b px-4 py-4 lg:order-none lg:min-h-0 lg:overflow-y-auto lg:border-b-0 lg:border-l" : "space-y-[22px] border-t px-6 py-8 xl:border-l xl:border-t-0 xl:pt-12"}`}>
      <h2 className="text-sm font-bold text-slate-600">AI RESPONSE FEEDBACK</h2>
      <div className="text-center"><p className={`${compactReview ? "text-2xl" : "text-4xl"} font-bold text-[#258bfa]`}>{weeklyCount} / 5</p><p className="mt-1 text-sm text-slate-600">Weekly quota feedback count</p></div>
      {compactReview ? <details className="rounded border border-[#e8eaed] p-2 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold">How to write feedback</summary>
        <p className="mt-2">Address the AI tutor directly. For example, ?You should have given a more detailed hint because I found the first hint unclear.?</p>
      </details> : <section className="space-y-3 rounded border border-[#e8eaed] p-3.5 text-sm leading-[1.6] text-slate-600">
        <h3 className="text-base font-bold text-[#5f6368]">How to write feedback</h3>
        <p>Address the AI tutor directly, preferably using the form “You should not have …” instead of “It …”. You should have a clear “I”.</p>
        <div><p>Examples:</p><p>• “You should not have given the correct answer explicitly.”</p><p>• “You should have given a second, more detailed hint, because the first hint was unclear.”</p></div>
      </section>}
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); save('feedback'); }}>
        <textarea ref={input} aria-label="Feedback for the AI tutor" aria-invalid={invalid} aria-describedby="feedback-notice" value={feedback} onChange={event => { setFeedback(event.target.value); setInvalid(false); }} placeholder="e.g. “You should not have given the final answer explicitly…”" className={`${focus} ${compactReview ? "min-h-20" : "min-h-[116px]"} w-full resize-y rounded border ${invalid ? 'border-red-600' : 'border-[#e8eaed]'} bg-white p-3.5 text-sm leading-6 text-slate-700 placeholder:text-slate-600`} />
        <div className="grid grid-cols-2 gap-3">
          <button type="submit" className={`${focus} flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded bg-[#1673d8] px-2 font-bold text-white hover:bg-blue-800`}><ReviewIcon asset="d69c2" />Submit</button>
          <button type="button" onClick={() => save('approved')} className={`${focus} flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded bg-[#70ce35] px-2 font-bold text-[#163608] hover:bg-[#88dc50] ${mode === 'v2' ? 'active:bg-[#56ab24] active:shadow-inner motion-safe:active:translate-y-px' : ''}`}><ReviewIcon asset="b6b07" />No Issue</button>
        </div>
        <p id="feedback-notice" role="status" className={`text-sm ${invalid ? 'text-red-700' : 'text-slate-600'}`}>{notice || 'Prototype feedback is stored only in this browser.'}</p>
      </form>
      {config.showLocalReviews && entries.length > 0 && <section className="space-y-3 border-t border-[#e8eaed] pt-4"><h3 className="font-semibold">Your local reviews</h3>{entries.slice(-3).reverse().map((entry, i) => <div key={`${entry.createdAt}-${i}`} className="rounded border border-[#e8eaed] bg-white p-3"><p className="break-words text-sm text-slate-700">{entry.text}</p><p className="mt-2 text-xs text-slate-600">{new Date(entry.createdAt).toLocaleString()}</p></div>)}</section>}
    </aside>
  </main>;
}
export default function App() {
  const [view, setView] = useState<View>('dialog');
  const [mode, setMode] = useState<ReviewMode | null>(null);
  const [entries, setEntries] = useState(loadFeedback);
  const [feedbackToast, setFeedbackToast] = useState<FeedbackEntry | null>(null);
  const [selectedReport, setSelectedReport] = useState<SampleReport | null>(null);
  const [focusFeedback, setFocusFeedback] = useState<FocusFeedbackTarget | null>(null);
  const main = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  function saveFeedback(entry: FeedbackEntry) {
    const next = [...entries, entry];
    setEntries(next);
    if (mode && (entry.kind === 'feedback' ? reviewModes[mode].showFeedbackToast : mode === 'v2')) {
      setFeedbackToast(entry);
    }
    try {
      localStorage.setItem(feedbackStorageKey, JSON.stringify(next));
      return true;
    } catch { return false; }
  }
  const go: Navigate = next => {
    setView(next);
    content.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };
  function startReview(nextMode: ReviewMode) {
    setFocusFeedback(null);
    setSelectedReport(null);
    setMode(nextMode);
    go('dialog');
  }
  function openReport(report: SampleReport) {
    setSelectedReport(report);
    go('report');
  }
  function openFeedback(id: string, entry: FeedbackEntry) {
    setMode(entry.mode ?? 'v3');
    setFocusFeedback({ id, entry, nonce: Date.now() });
    setView('dialog');
  }
  function resetAll() {
    setEntries([]);
    setFeedbackToast(null);
    setFocusFeedback(null);
    setSelectedReport(null);
    try {
      localStorage.removeItem('tutor-review-feedback');
      localStorage.removeItem(feedbackStorageKey);
    } catch {
      // ignore
    }
  }
  useLayoutEffect(() => {
    if (view !== 'dashboard') main.current?.focus({ preventScroll: true });
  }, [view]);
  useEffect(() => {
    if (!feedbackToast) return;
    const timeout = window.setTimeout(() => setFeedbackToast(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [feedbackToast]);
  if (mode === null) return <AdminPanel onStart={startReview} />;

  return <div className="flex h-dvh flex-col overflow-hidden bg-[#f8fafc] text-sm text-[#0f172a]">
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:bottom-6">
      {feedbackToast && <div className={`flex items-start gap-3 rounded-xl border border-[#d9e2ef] border-l-4 border-l-[#059669] px-4 py-4 shadow-xl sm:w-96 ${tones.green}`}>
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#70ce35] text-lg font-bold text-[#163608]">✓</span>
        <div className="min-w-0">
          <p className="text-base leading-8 font-bold">{feedbackToast.kind === 'approved' ? 'Marked as No Issue' : 'Feedback recorded'}</p>
          {feedbackToast.kind === 'feedback' && <p className="text-sm leading-5 text-slate-700">You can view it under Submitted Feedback on the Dashboard.</p>}
        </div>
      </div>}
    </div>
    <header className="flex min-h-14 shrink-0 items-center gap-3 border border-[#d9dee6] bg-white px-6">
      <button type="button" aria-label="AI logo — open Admin Panel" onClick={() => {
        setFeedbackToast(null);
        setMode(null);
      }} className={`${focus} ${bold} flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[#0b5bd3] text-sm text-white hover:bg-blue-800`}>AI</button>
      <p className="text-sm font-semibold">{view === 'dialog' ? `AI Tutor • ${mode}` : 'AI Tutor • Dashboard'}</p>
    </header>
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="shrink-0 border-r border-[#d9dee6] bg-white p-3 md:w-[220px] md:pt-4">
        <nav aria-label="Main navigation" className="flex flex-wrap gap-1 md:flex-col">
          <button aria-current={view === 'dialog' ? 'page' : undefined} onClick={() => go('dialog')} className={`${focus} min-h-11 rounded-md px-3 text-left text-sm font-semibold ${view === 'dialog' ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-50'}`}>Dialog Review</button>
          {reviewModes[mode].showDashboard && <button aria-current={view === 'dashboard' ? 'page' : view !== 'dialog' ? 'location' : undefined} onClick={() => go('dashboard')} className={`${focus} min-h-11 rounded-md px-3 text-left text-sm font-semibold ${view !== 'dialog' ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-50'}`}>Dashboard</button>}
        </nav>
      </aside>
      <div ref={content} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
    {view === 'dialog' ? (mode === 'v3' ? <V3DialogReview key="v3" questions={codingQuestions} entries={entries} onSave={saveFeedback} focusFeedback={focusFeedback} onClearFocus={() => setFocusFeedback(null)} onBackToDashboard={() => go('dashboard')} /> : <DialogReview key={mode} mode={mode} entries={entries} onSave={saveFeedback} />) : view === 'dashboard' ? (mode === 'v3' ? <V3Dashboard entries={entries} onOpenReport={openReport} onOpenFeedback={openFeedback} onResetAll={resetAll} /> : mode === 'v2' ? <ImpactDashboard entries={entries} /> : <Dashboard go={go} entries={entries} />) : view === 'report' && selectedReport ? <>
      <header className="flex min-h-16 flex-wrap items-center gap-4 border-b border-[#e2e8f0] bg-white px-6 py-3">
        <Back go={go} />
        <h1 className="min-w-0 flex-1 text-sm">
          <span className="text-slate-600">My Impact &gt; </span>
          <span className={bold}>{selectedReport.topic} (#RPT-{selectedReport.id})</span>
        </h1>
        <Badge tone={selectedReport.tone}>{selectedReport.status}</Badge>
      </header>
      <main ref={main} tabIndex={-1} aria-label={`${selectedReport.topic} (#RPT-${selectedReport.id})`} className="outline-none">
        <ConversationReportView report={selectedReport} onBack={() => go('dashboard')} />
      </main>
    </> : <>
      <header className="flex min-h-16 flex-wrap items-center gap-4 border-b border-[#e2e8f0] bg-white px-6 py-3">
        <Back go={go} /><h1 className="min-w-0 flex-1 text-sm"><span className="text-slate-600">My Impact &gt; </span><span className={bold}>{titles[view === 'report' ? 'resolution' : view]}</span></h1>
        <Badge tone={view === 'problems' ? 'red' : view === 'awaiting' || view === 'pipeline' ? 'amber' : view === 'resolution' ? 'green' : 'blue'}>{view === 'conversations' ? 'Semester Winter 26/27' : view === 'problems' ? '31 Interventions Logged' : view === 'awaiting' ? 'Avg Turnaround: 1.8 Days' : view === 'resolution' ? '✓ Fixed in Prompt Update (v2.4.1)' : 'Under Review'}</Badge>
      </header>
      <main ref={main} tabIndex={-1} aria-label={titles[view === 'report' ? 'resolution' : view]} className="p-5 outline-none lg:p-6">
        {view === 'resolution' || view === 'pipeline' ? <ReportDetail pipeline={view === 'pipeline'} go={go} /> : <Registry view={view === 'report' ? 'conversations' : view} go={go} />}
      </main>
    </>}
      </div>
    </div>
  </div>;
}
