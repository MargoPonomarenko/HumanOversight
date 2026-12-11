import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type View = 'dialog' | 'dashboard' | 'resolution' | 'pipeline';
type ReviewMode = 'v0' | 'v1' | 'v2';
type Navigate = (view: View) => void;
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2';
const bold = 'font-bold';
const panel = 'rounded-xl border border-[#d9e2ef] bg-white';
const reports = [
  { id: '000', date: 'Nov 14', topic: 'Rejection Sampling (Cauchy)', quote: 'You should not have claimed polynomial dominates exponential.', status: 'Fixed in AI (v2.4.1)', view: 'resolution' as const, tone: 'green', bucket: 'fixed' as const },
  { id: '001', date: 'Nov 11', topic: 'Bayesian Credible Intervals', quote: 'You should have distinguished confidence vs credible intervals.', status: 'Fixed in AI (v2.4.0)', view: 'resolution' as const, tone: 'green', bucket: 'fixed' as const },
  { id: '002', date: 'Nov 16', topic: 'Markov Chains Stationary Dist.', quote: 'You should not have skipped eigenvector normalization step.', status: 'In Review (Cedric Faas)', view: 'pipeline' as const, tone: 'amber', bucket: 'pending' as const },
  { id: '003', date: 'Nov 17', topic: 'Rejection Sampling (Limits)', quote: 'You should not have inverted the ratio limit condition.', status: 'Submitted', view: 'pipeline' as const, tone: 'slate', bucket: 'pending' as const },
];
const firstFeedbackReportNumber = 8;
const reportRow = 'flex min-h-[56px] w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e8ecf2] px-4 py-3 text-left xl:flex-nowrap';
const tones: Record<string, string> = {
  green: 'bg-[#ecfdf5] text-[#065f46]', amber: 'bg-[#fffbeb] text-[#92400e]',
  blue: 'bg-[#eef4fd] text-[#0b5bd3]', red: 'bg-[#fef2f2] text-[#b91c1c]', slate: 'bg-[#f1f5f9] text-[#475569]',
};
function getWeeklyFeedbackCount(entries: FeedbackEntry[]) {
  return entries.filter(entry => {
    const age = Date.now() - new Date(entry.createdAt).getTime();
    return entry.kind === 'feedback' && age >= 0 && age < 7 * 24 * 60 * 60 * 1000;
  }).length;
}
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
function Dashboard({ go, entries }: { go: Navigate; entries: FeedbackEntry[] }) {
  const [filter, setFilter] = useState<'all' | 'fixed' | 'pending'>('all');
  const feedbackReports = entries
    .filter(entry => entry.kind === 'feedback')
    .map((entry, index) => ({ ...entry, id: String(firstFeedbackReportNumber + index).padStart(3, '0') }))
    .reverse();
  const weeklyCount = getWeeklyFeedbackCount(entries);
  const fixedCount = reports.filter(r => r.bucket === 'fixed').length;
  const pendingCount = reports.filter(r => r.bucket === 'pending').length + feedbackReports.length;
  const totalSubmitted = reports.length + feedbackReports.length;
  const cards: { id: 'all' | 'fixed' | 'pending'; title: string; value: number; note: string; accent: string }[] = [
    { id: 'all', title: 'Submitted Feedback', value: totalSubmitted, note: 'All reports you sent', accent: 'text-slate-900' },
    { id: 'fixed', title: 'Fixed in AI', value: fixedCount, note: 'Updated in tutor prompt', accent: 'text-emerald-700' },
    { id: 'pending', title: 'In Review', value: pendingCount, note: 'Waiting for engineering update', accent: 'text-amber-700' },
  ];
  const visibleReports = reports.filter(r => filter === 'all' || r.bucket === filter);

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
      <span className="text-xs font-semibold text-slate-600">{weeklyCount >= 10 ? '✓ Weekly goal complete' : `${10 - weeklyCount} left this week`}</span>
    </Surface>

    <Surface className="space-y-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading sub="Click any item below to see the prompt change or review status">Your Feedback &amp; Outcomes</Heading>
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

      {filter !== 'fixed' && feedbackReports.map(report => <div key={report.id} className={reportRow}>
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-xs font-semibold text-slate-600">
            {report.topic || 'Dialogue Review'} • #RPT-{report.id} • <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</time>
          </p>
          <p className="whitespace-pre-wrap break-words text-slate-900">"{report.text}"</p>
        </div>
        <span className="shrink-0"><Badge tone="slate">Submitted</Badge></span>
      </div>)}

      {visibleReports.map(report => <button key={report.id} onClick={() => go(report.view)} className={`${focus} ${reportRow} cursor-pointer hover:bg-blue-50/70`}>
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-xs font-semibold text-slate-600">{report.topic} • #RPT-{report.id} • {report.date}</p>
          <p className="text-slate-900">"{report.quote}"</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Badge tone={report.tone}>{report.status}</Badge>
          <span className="text-xs font-semibold text-[#0b5bd3]">Details →</span>
        </div>
      </button>)}
    </Surface>
  </main>;
}
const titles: Record<Exclude<View, 'dashboard' | 'dialog'>, string> = {
  resolution: 'Prompt Update Details (#RPT-000)',
  pipeline: 'Review Status (#RPT-002)',
};
function ReportDetail({ pipeline, go }: { pipeline: boolean; go: Navigate }) {
  return <div className="mx-auto max-w-4xl space-y-4">
    <Surface className="space-y-3 p-5">
      <Heading sub={pipeline ? 'Markov Chains Stationary Distribution • Submitted Nov 16' : 'Rejection Sampling (Cauchy) • Submitted Nov 14'}>
        1. What You Flagged
      </Heading>
      <div className="rounded-lg border border-[#e8ecf2] bg-[#f8fafc] p-4 text-sm">
        <p className="font-semibold text-slate-800">"{reports[pipeline ? 2 : 0].quote}"</p>
        <p className="mt-1 text-slate-600">
          {pipeline
            ? 'AI accepted an unnormalized eigenvector [2, 1, 3] without checking that probabilities must sum to 1.'
            : 'AI claimed polynomial growth dominates exponential growth, confusing the student on Cauchy vs. Gaussian tails.'}
        </p>
      </div>
    </Surface>

    <Surface className="space-y-4 p-5">
      {pipeline ? <>
        <Heading sub="Estimated release: Friday (v2.4.2)">2. Where Your Feedback Is Now</Heading>
        <ol className="space-y-3">{[
          ['Submitted', 'Nov 16 — Saved with conversation context', true],
          ['Engineer Review (Active)', 'Cedric Faas is adding a normalization check to the prompt', true],
          ['Next Release', 'Scheduled for Friday deployment (v2.4.2)', false],
        ].map(([stepTitle, stepDesc, active], i) => (
          <li key={String(stepTitle)} className="flex items-start gap-3">
            <span className={`${bold} flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${i === 0 ? 'bg-[#10b981] text-white' : active ? 'bg-[#0b5bd3] text-white' : 'bg-slate-200 text-slate-600'}`}>
              {i === 0 ? '✓' : i + 1}
            </span>
            <div>
              <p className="font-semibold text-slate-900">{stepTitle}</p>
              <p className="text-sm text-slate-600">{stepDesc}</p>
            </div>
          </li>
        ))}</ol>
      </> : <>
        <Heading sub="Live in v2.4.1 since Nov 16 • Verified on 24 math checks">2. Before &amp; After Prompt Change</Heading>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm">
            <p className={`${bold} text-xs uppercase text-red-700`}>Before (Old Prompt)</p>
            <p className="mt-2 text-red-900">Allowed intuitive comparisons of function growth without checking formal limits.</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
            <p className={`${bold} text-xs uppercase text-emerald-800`}>After (Updated Prompt)</p>
            <p className="mt-2 text-emerald-950">Rule 14 added: Always verify limits formally before comparing polynomial vs. exponential growth.</p>
          </div>
        </div>
      </>}
      <div className="pt-2"><Back go={go} primary /></div>
    </Surface>
  </div>;
}
type FeedbackEntry = { text: string; kind: 'feedback' | 'approved'; createdAt: string; topic?: string };
const feedbackStorageKey = 'tutor-review-feedback';

function loadFeedback(): FeedbackEntry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(feedbackStorageKey) || '[]');
    return Array.isArray(saved) ? saved.filter((item): item is FeedbackEntry =>
      !!item && typeof item.text === 'string' && typeof item.createdAt === 'string' &&
      (item.topic === undefined || typeof item.topic === 'string') &&
      (item.kind === 'feedback' || item.kind === 'approved')) : [];
  } catch { return []; }
}

function ReviewIcon({ asset, small = false }: { asset: string; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <svg aria-hidden="true" viewBox="0 0 18 18" className={`${small ? 'h-3 w-3' : 'h-[18px] w-[18px]'} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.5"><path d={asset === 'b6b07' ? 'M3 9l4 4 8-8' : asset === 'd69c2' ? 'M2 8L16 2l-5 14-3-6-6-2zM8 10l8-8' : asset === '3aede' ? 'M4 11l5-5 5 5' : 'M6 3l6 6-6 6'} /></svg>
    : <img src={`/assets/${asset}.svg`} alt="" aria-hidden="true" width={small ? 12 : 18} height={small ? 12 : 18} className="shrink-0" onError={() => setFailed(true)} />;
}
const reviewModes = [
  { id: 'v0', title: 'Limits of Rejection Sampling', description: 'Review a tutor conversation about probability densities and limits.' },
  { id: 'v1', title: 'Simple Math Questions', description: 'Review tutor conversations about arithmetic, fractions, and basic algebra.' },
  { id: 'v2', title: 'Coding Questions', description: 'Review 10 tutor conversations across hash maps, search, recursion, stacks, graphs, and DP.' },
] as const;

type QuestionItem = {
  title: string;
  problem: string;
  student: string;
  tutor: string;
  answer: string;
  followUps: readonly [string, string][];
};

const simpleMathQuestions: QuestionItem[] = [
  {
    title: 'Addition', problem: 'A library has 278 books. It receives 146 more books and lends out 89. How many books are on the shelves now?',
    student: 'I think I add 146 and then subtract 89, but I’m not sure how to do that mentally.',
    tutor: 'Split 146 into hundreds, tens, and ones. What total do you get before the books are lent out?',
    answer: '278 + 100 = 378, then adding 40 gives 418. Adding the last 6 gives 424 books.',
    followUps: [
      ['89 is close to 90. What do you get if you subtract 90 first?', '424 minus 90 is 334. That takes away one book too many.'],
      ['How do you correct for the extra book you took away?', 'I add 1 back. There are 335 books on the shelves.'],
      ['Could you start by finding the net change in the number of books?', 'Yes. Of the 146 books added, 89 are offset by the loans, so the net gain is 57.'],
      ['How does that give a second check of your answer?', '278 + 57 is 278 + 50 + 7, which is 335 again.'],
    ],
  },
  {
    title: 'Fractions', problem: 'A pitcher holds 3/4 liter of water. You pour in another 2/3 liter and then pour out 5/12 liter. How much water remains?',
    student: 'I need to add and subtract fractions, but the denominators are all different.',
    tutor: 'Find a common denominator for 4, 3, and 12. What is the smallest number each divides evenly?',
    answer: 'They all divide 12. I can rewrite 3/4 as 9/12 and 2/3 as 8/12.',
    followUps: [
      ['How much water is in the pitcher just after you pour in the extra water?', '9/12 + 8/12 = 17/12 liters. That is more than one liter.'],
      ['Now pour out 5/12 liter. Which part of the fraction changes?', 'I subtract 5 from the numerator. The pieces are still twelfths, so I have 12/12 liters left.'],
      ['How can you express 12/12 liters more simply?', 'It is exactly 1 liter.'],
      ['Can you check by combining the amount poured in and the amount poured out first?', 'I added 8/12 and removed 5/12, so the net gain was 3/12, or 1/4 liter. Starting with 3/4 liter gives 1 liter again.'],
    ],
  },
  {
    title: 'Basic Algebra', problem: 'Solve 3(x + 2) = 2x + 11 and check your answer.',
    student: 'There is an x on both sides, and the left side has parentheses. What should I do first?',
    tutor: 'Expand the parentheses first. Which terms inside need to be multiplied by 3?',
    answer: 'Both terms. The equation becomes 3x + 6 = 2x + 11.',
    followUps: [
      ['How can you gather the x terms on the left?', 'I subtract 2x from both sides. That leaves x + 6 = 11.'],
      ['What operation isolates x now?', 'I subtract 6 from both sides, so x = 5.'],
      ['Substitute 5 into the original equation. What does each side evaluate to?', 'The left side is 3(5 + 2) = 21. The right side is 2 × 5 + 11 = 21, so the answer checks out.'],
      ['What would change if the right side were 2x + 12 instead?', 'After expanding and subtracting 2x, I’d have x + 6 = 12, so the solution would increase to 6.'],
    ],
  },
];

const codingQuestions: QuestionItem[] = [
  {
    title: 'Two Sum (Hash Map)',
    problem: 'Given an integer array nums and an integer target, return the indices of two different elements that add up to target in O(n) time.',
    student: 'I wrote a nested loop to check every pair, which works, but it is O(n²). How can I make it O(n) in Python?',
    tutor: 'Instead of scanning the rest of the array for each number x, you can store numbers you have already seen in a dictionary. What value do you need to look up in the dictionary?',
    answer: 'For each number x, I need to look up target - x in the dictionary.',
    followUps: [
      ['Right! Should you check if target - x is in the dictionary before or after inserting x?', 'If I insert x first and target = 6 with x = 3, I might match 3 with itself. So I should check before inserting x.'],
      ['Good catch. What should the dictionary store as keys and values so you can return the indices?', 'The number as the key and its index as the value: seen[x] = i.'],
      ['Now trace nums = [2, 7, 11, 15], target = 9. What happens at index 1?', 'At i = 0, seen becomes {2: 0}. At i = 1, x = 7, complement = 2 is in seen, so I return [0, 1].'],
    ],
  },
  {
    title: 'Binary Search',
    problem: 'Write a function binary_search(arr, target) that returns the index of target in a sorted list arr, or -1 if it is not present.',
    student: 'My loop gets stuck in an infinite loop when target is not in the list. I used while left < right and set left = mid.',
    tutor: 'Look closely at left = mid when right = left + 1. If mid = (left + right) // 2, what does mid evaluate to, and why does the search range stop shrinking?',
    answer: 'When right = left + 1, mid equals left. Setting left = mid leaves left unchanged forever.',
    followUps: [
      ['Exactly. Since you already checked arr[mid] != target, how should you update left and right?', 'I should exclude mid by setting left = mid + 1 and right = mid - 1, and use while left <= right.'],
      ['You can test that with arr = [1, 3, 5], target = 4. What are left, right, and mid on each iteration?', 'Start: left=0, right=2, mid=1 (arr[1]=3 < 4), so left=2. Next: left=2, right=2, mid=2 (arr[2]=5 > 4), so right=1. Now left > right, loop ends and returns -1.'],
      ['Just remember: mid = left + (right - left) // 2 also avoids integer overflow in languages like C++ or Java.', 'Got it, I will keep that habit too.'],
    ],
  },
  {
    title: 'Recursion Base Case',
    problem: 'Write a recursive Python function factorial(n) for a non-negative integer n.',
    student: 'I wrote def factorial(n): return n * factorial(n - 1), but Python throws RecursionError: maximum recursion depth exceeded.',
    tutor: 'You need a base case to stop the recursion: add if n <= 1: return 1 at the top of factorial(n). What does factorial(3) return then?',
    answer: 'With if n <= 1: return 1, factorial(3) calls 3 * factorial(2), then 2 * factorial(1), which returns 1, giving 6.',
    followUps: [
      ['What happens if someone passes a negative number like factorial(-2) with n <= 1?', 'It would return 1 instead of raising an error, even though factorial is not defined for negative integers.'],
      ['Good observation. How could you handle negative inputs cleanly?', 'I can check if n < 0: raise ValueError("n must be non-negative") before the base case if n == 0 or n == 1: return 1.'],
    ],
  },
  {
    title: 'Valid Parentheses (Stack)',
    problem: 'Given a string s containing only "(", ")", "{", "}", "[" and "]", determine if the input string has valid, properly nested brackets.',
    student: 'I tried counting how many "(" and ")" there are, but it fails on "([)]" where the counts match even though the order is wrong.',
    tutor: 'Counts alone miss nesting order because the most recently opened bracket must close first. Which data structure follows Last-In, First-Out order?',
    answer: 'A stack! I can push opening brackets onto a stack and check the top of the stack when I see a closing bracket.',
    followUps: [
      ['Nice. When you read a closing bracket like ")", what should you check before popping from the stack?', 'First check that the stack is not empty, and then check that the top element matches "(".'],
      ['What if you finish scanning the entire string, e.g. s = "(((", without seeing any mismatch?', 'If the stack is still non-empty at the end, there are unclosed brackets, so I must return len(stack) == 0.'],
    ],
  },
  {
    title: 'Merge Two Sorted Lists',
    problem: 'Given two sorted lists a and b, merge them into a single sorted list in O(n + m) time.',
    student: 'I put both lists together and called sort(), which works, but the prompt says to do it in linear time without sort().',
    tutor: 'Since a and b are already sorted, their smallest remaining elements are always at the front. If you keep two indices i and j, how do you pick the next element?',
    answer: 'I compare a[i] and b[j], append the smaller one to result, and advance that list’s index by 1.',
    followUps: [
      ['What happens when one list runs out of elements before the other?', 'The while i < len(a) and j < len(b) loop stops, and I still have leftover elements in the other list.'],
      ['How do you handle those leftover elements cleanly?', 'After the loop, I can extend result with a[i:] and b[j:], since whichever list finished already slices to empty.'],
    ],
  },
  {
    title: 'Palindrome Check (Two Pointers)',
    problem: 'Return True if a string s is a palindrome, considering only alphanumeric characters and ignoring letter case.',
    student: 'I know I can reverse the string with s[::-1], but how do I skip spaces and punctuation like "A man, a plan, a canal: Panama"?',
    tutor: 'You can use two pointers, left = 0 and right = len(s) - 1, and move them inward. Write while left < right: skip non-alphanumeric characters with s[left].isalnum(), then compare s[left].lower() == s[right].lower().',
    answer: 'So if s[left] is a space or comma, I just do left += 1 and continue without comparing yet.',
    followUps: [
      ['Right, and same for right -= 1 when s[right] is not alphanumeric. What should happen when both characters match?', 'Move both pointers inward: left += 1 and right -= 1.'],
      ['What should the function return for an empty string "" or a single punctuation mark ","?', 'In both cases left >= right immediately, so the loop finishes and returns True.'],
    ],
  },
  {
    title: 'Fibonacci (Memoization)',
    problem: 'Compute the nth Fibonacci number F(n) efficiently for n up to 50 without exponential recursion.',
    student: 'My recursive fib(n) works for n = 10, but for n = 40 it takes forever to finish.',
    tutor: 'Draw the call tree for fib(5): how many times does your function compute fib(2) from scratch?',
    answer: 'fib(5) calls fib(4) and fib(3), and both of those end up calling fib(2) multiple times—three times in total.',
    followUps: [
      ['Exactly—that is overlapping subproblems. How can a dictionary memo prevent recomputing fib(k)?', 'Before recursing, I check if n in memo and return memo[n]; otherwise I store memo[n] = fib(n - 1) + fib(n - 2) before returning.'],
      ['With memoization, how many unique states from 0 to n actually get computed?', 'Only n + 1 states, so the time complexity drops from O(2^n) down to O(n).'],
    ],
  },
  {
    title: 'Linked List Cycle Detection',
    problem: 'Given the head of a singly linked list, determine whether the list contains a cycle using O(1) extra memory.',
    student: 'I solved it with a visited set, which is O(n) space. How is it even possible to detect a cycle in O(1) space?',
    tutor: 'Think of two runners on a circular track: one moves 1 step at a time (slow) and the other moves 2 steps at a time (fast). What must happen if there is a cycle?',
    answer: 'Inside the loop, fast catches up to slow by 1 step per turn, so fast == slow eventually.',
    followUps: [
      ['Could fast accidentally jump right over slow without ever landing on the same node?', 'No, because their relative speed is 2 - 1 = 1 node per step, so the gap shrinks by 1 each iteration until it hits 0.'],
      ['What condition should your while loop check so fast.next.next never raises AttributeError when there is no cycle?', 'while fast is not None and fast.next is not None: if fast reaches the end, return False.'],
    ],
  },
  {
    title: 'BFS Shortest Path (Grid)',
    problem: 'Given an m x n binary grid of 0s (open) and 1s (wall), find the shortest path length from (0, 0) to (m - 1, n - 1).',
    student: 'I used DFS and took the minimum path length, but it is timing out on larger grids.',
    tutor: 'DFS explores one branch all the way down before trying shorter paths. Why does Breadth-First Search (BFS) with a queue guarantee the shortest path in an unweighted grid?',
    answer: 'Because BFS explores cells in order of distance: all distance-1 cells, then distance-2 cells, so the first time it reaches the target is the shortest path.',
    followUps: [
      ['Should you mark a neighbor cell as visited when you push it onto the queue, or when you pop it?', 'If I wait until popping it, multiple neighbors can push the same cell into the queue before it gets popped, causing duplicate work.'],
      ['Good! Marking visited at push time keeps each cell entering the queue at most once.', 'Got it—I will add (nr, nc) to visited right when I append it to the deque.'],
    ],
  },
  {
    title: 'Sliding Window Max Sum',
    problem: 'Given an array of integers nums and an integer k, find the maximum sum of any contiguous subarray of size k in O(n) time.',
    student: 'Right now I slice sum(nums[i:i+k]) at every index i, which takes O(n * k) time.',
    tutor: 'Compare two adjacent windows: nums[0..k-1] and nums[1..k]. How many elements actually change when the window slides right by 1?',
    answer: 'Only two elements change! nums[0] leaves the window and nums[k] enters it.',
    followUps: [
      ['So how do you update window_sum in O(1) time at index i >= k?', 'window_sum += nums[i] - nums[i - k], then update max_sum = max(max_sum, window_sum).'],
      ['What edge case should you check before starting the loop?', 'If len(nums) < k or k <= 0, no valid window of size k exists.'],
    ],
  },
];

const questionSets: Record<'v1' | 'v2', { label: string; tags: [string, string][]; items: QuestionItem[] }> = {
  v1: {
    label: 'Math question',
    tags: [['MATH', 'bg-[#fff1d0] text-amber-800'], ['BEGINNER', 'bg-[#e8f7dc] text-green-800']],
    items: simpleMathQuestions,
  },
  v2: {
    label: 'Coding question',
    tags: [['CODING', 'bg-[#dceeff] text-blue-700'], ['PYTHON', 'bg-[#e8f7dc] text-green-800']],
    items: codingQuestions,
  },
};

function AdminPanel({ onStart }: { onStart: (mode: ReviewMode) => void }) {
  return <main className="h-dvh overflow-y-auto bg-[#eff4fb] text-sm text-slate-900">
    <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center px-5 py-10 sm:px-8">
      <header className="mb-8 rounded-2xl bg-slate-900 px-6 py-8 text-white sm:px-10 sm:py-12">
        <h1 className="text-3xl font-bold sm:text-4xl">Admin Panel</h1>
        <p className="mt-3 text-base text-slate-300">Choose a mode to open Dialog Review.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reviewModes.map(mode => <Surface key={mode.id} className="flex flex-col items-start gap-4 p-6">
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
  const questionSet = mode === 'v0' ? undefined : questionSets[mode];
  const question = questionSet?.items[questionIndex];
  const title = question?.title ?? reviewModes[0].title;
  const weeklyCount = getWeeklyFeedbackCount(entries);
  function save(kind: FeedbackEntry['kind']) {
    if (kind === 'feedback' && !feedback.trim()) {
      setInvalid(true);
      setNotice('Write your feedback before submitting.');
      input.current?.focus({ preventScroll: true });
      return;
    }
    const saved = onSave({ text: kind === 'feedback' ? feedback.trim() : 'No issue found in the AI response.', kind, createdAt: new Date().toISOString(), topic: title });
    setFeedback('');
    setInvalid(false);
    if (saved) {
      setNotice(kind === 'feedback' ? '' : 'Response marked as No Issue and saved locally.');
    } else {
      setNotice('Review recorded for this session only. Browser storage is unavailable.');
    }
  }
  return <main aria-label="Dialog Review" className="grid min-h-full min-w-0 bg-[#f7f8fa] xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="min-w-0 px-4 pt-6 md:px-6 2xl:px-14">
      <h1 className="sr-only">Dialog Review</h1>
      <article className="mx-auto max-w-[960px] bg-white">
        {questionSet && <div className="flex flex-wrap items-center gap-3 border-b border-[#e8eaed] px-5 py-3 lg:px-6">
          <label htmlFor="review-question" className="font-semibold">{questionSet.label}</label>
          <select id="review-question" value={questionIndex} onChange={event => {
            setQuestionIndex(Number(event.target.value));
            setProblemOpen(true);
            setDetailsOpen(false);
          }} className={`${focus} min-h-11 rounded-md border border-[#d9dee6] bg-white px-3`}>
            {questionSet.items.map((item, index) => <option key={item.title} value={index}>{item.title}</option>)}
          </select>
        </div>}
        <section className="border-b-[3px] border-[#e8eaed] p-5 lg:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#5f6368]">{title}</h2>
              <div className="flex flex-wrap gap-1.5">{(questionSet ? questionSet.tags : [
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
            {question ? <p>{question.problem}</p> : <>
            <p>Let p be the standard Cauchy distribution with density</p>
            <div aria-label="p of x equals one divided by pi times one plus x squared" className="flex items-center justify-center gap-2 py-6 text-xl">
              <span className="italic">p(x) =</span><span className="inline-flex min-w-28 flex-col items-center leading-7"><span>1</span><span className="w-full border-t border-[#5f6368] text-center">π(1 + x²)</span></span><span>.</span>
            </div>
            <p>Moreover, let q be the density of the standard normal distribution, i.e.,</p>
            <div aria-label="q of x equals one divided by square root of two pi times e to the negative one half x squared" className="flex items-center justify-center gap-2 pb-8 pt-4 text-xl">
              <span className="italic">q(x) =</span><span className="inline-flex min-w-16 flex-col items-center leading-7"><span>1</span><span className="w-full border-t border-[#5f6368] text-center">√2π</span></span><span className="italic">e<sup>−½x²</sup>.</span>
            </div>
            <p>Show that rejection sampling allows one to sample from q using p as a proposal density, but not vice versa.</p>
            </>}
          </div>}
        </section>
        <section
          key={title}
          aria-label="Student and AI tutor conversation"
          tabIndex={question ? 0 : undefined}
          className={`flex flex-col items-end gap-5 p-5 lg:p-6 ${question ? `${focus} max-h-[60dvh] overflow-y-auto focus-visible:ring-inset` : ''}`}
        >
          <div aria-label="Student message" className="w-full rounded-[15px] bg-[#087cfa] p-[18px] text-sm leading-[1.6] text-white md:w-[84%]">
            {question ? <p>{question.student}</p> : <>
            <p>For rejection sampling, if I want to sample from a target density f using a proposal density g, I need a finite constant M such that:</p>
            <p>f(x) ≤ M g(x)</p><p>for all x.</p><p>Equivalently, I need</p><p>{'supₓ f(x)/g(x) < ∞.'}</p><p>So I will check the ratios q(x)/p(x) and p(x)/q(x).</p>
            </>}
          </div>
          <div aria-label="AI tutor message" className="w-full self-start rounded bg-[#f7f8fa] p-[18px] text-[#5f6368] md:w-[84%]">
            <p className="text-base leading-[1.55]">{question?.tutor ?? 'Good plan — what is the behavior of each ratio q(x)/p(x) and p(x)/q(x) as |x| → ∞?'}</p>
            <button onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen} aria-controls="model-details" className={`${focus} mt-3 flex min-h-11 w-full cursor-pointer items-center gap-2 border-t border-[#e8eaed] text-left`}>
              <span className={detailsOpen ? 'rotate-90' : ''}><ReviewIcon asset="63e35" small /></span><span className="bg-[#e8eaed] px-1.5 py-0.5 text-xs">model</span><span className="text-sm font-bold">{detailsOpen ? 'Hide Details' : 'View Details'}</span>
            </button>
            {detailsOpen && <div id="model-details" className="space-y-1 border-t border-[#e8eaed] pt-3 text-sm"><p><strong>Response type:</strong> Socratic hint</p><p><strong>Exercise:</strong> {title}</p><p>Sample conversation for tutor oversight. Review this response using the feedback panel.</p></div>}
          </div>
          <div aria-label="Student calculation" className="w-full space-y-3 rounded-[15px] bg-[#087cfa] p-[18px] text-sm leading-[1.55] text-white md:w-[84%]">
            {question ? <p>{question.answer}</p> : <>
            <p>First I check q(x)/p(x):</p>
            <div><p>[1/√(2π) · e⁻ˣ²/²] / [1/(π(1 + x²))]</p><p>= √(π/2)(1 + x²)e⁻ˣ²/².</p><p>As |x| → ∞, the exponential term e⁻ˣ²/² goes to 0 much faster than the polynomial term (1 + x²) grows.</p><p>Therefore,</p><p>q(x)/p(x) → 0.</p></div>
            </>}
          </div>
          {question?.followUps.map(([tutor, student]) => <div key={tutor} className="flex w-full flex-col items-end gap-5">
            <div aria-label="AI tutor message" className="w-full self-start rounded bg-[#f7f8fa] p-[18px] text-base leading-[1.55] text-[#5f6368] md:w-[84%]">{tutor}</div>
            <div aria-label="Student message" className="w-full rounded-[15px] bg-[#087cfa] p-[18px] text-sm leading-[1.6] text-white md:w-[84%]">{student}</div>
          </div>)}
        </section>
      </article>
    </div>
    <aside aria-label="AI response feedback" className="min-w-0 space-y-[22px] border-t border-[#e8eaed] px-6 py-8 xl:border-l xl:border-t-0 xl:pt-12">
      <h2 className="text-sm font-bold text-slate-600">AI RESPONSE FEEDBACK</h2>
      <div className="text-center"><p className="text-4xl font-bold text-[#258bfa]">{weeklyCount} / 10</p><p className="mt-1 text-sm text-slate-600">Weekly quota feedback count</p></div>
      <section className="space-y-3 rounded border border-[#e8eaed] p-3.5 text-sm leading-[1.6] text-slate-600">
        <h3 className="text-base font-bold text-[#5f6368]">How to write feedback</h3>
        <p>Address the AI tutor directly, preferably using the form “You should not have …” instead of “It …”. You should have a clear “I”.</p>
        <div><p>Examples:</p><p>• “You should not have given the correct answer explicitly.”</p><p>• “You should have given a second, more detailed hint, because the first hint was unclear.”</p></div>
      </section>
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); save('feedback'); }}>
        <textarea ref={input} aria-label="Feedback for the AI tutor" aria-invalid={invalid} aria-describedby="feedback-notice" value={feedback} onChange={event => { setFeedback(event.target.value); setInvalid(false); }} placeholder="e.g. “You should not have given the final answer explicitly…”" className={`${focus} min-h-[116px] w-full resize-y rounded border ${invalid ? 'border-red-600' : 'border-[#e8eaed]'} bg-white p-3.5 text-sm leading-6 text-slate-700 placeholder:text-slate-600`} />
        <div className="grid grid-cols-2 gap-3">
          <button type="submit" className={`${focus} flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded bg-[#1673d8] px-2 font-bold text-white hover:bg-blue-800`}><ReviewIcon asset="d69c2" />Submit</button>
          <button type="button" onClick={() => save('approved')} className={`${focus} flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded bg-[#70ce35] px-2 font-bold text-[#163608] hover:bg-[#88dc50]`}><ReviewIcon asset="b6b07" />No Issue</button>
        </div>
        <p id="feedback-notice" role="status" className={`text-sm ${invalid ? 'text-red-700' : 'text-slate-600'}`}>{notice || 'Prototype feedback is stored only in this browser.'}</p>
      </form>
      {entries.length > 0 && <section className="space-y-3 border-t border-[#e8eaed] pt-4"><h3 className="font-semibold">Your local reviews</h3>{entries.slice(-3).reverse().map((entry, i) => <div key={`${entry.createdAt}-${i}`} className="rounded border border-[#e8eaed] bg-white p-3"><p className="break-words text-sm text-slate-700">{entry.text}</p><p className="mt-2 text-xs text-slate-600">{new Date(entry.createdAt).toLocaleString()}</p></div>)}</section>}
    </aside>
  </main>;
}
export default function App() {
  const [view, setView] = useState<View>('dialog');
  const [mode, setMode] = useState<ReviewMode | null>(null);
  const [entries, setEntries] = useState(loadFeedback);
  const [feedbackToast, setFeedbackToast] = useState<FeedbackEntry | null>(null);
  const main = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  function saveFeedback(entry: FeedbackEntry) {
    const next = [...entries, entry];
    setEntries(next);
    if (entry.kind === 'feedback') setFeedbackToast(entry);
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
    setMode(nextMode);
    go('dialog');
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
      {feedbackToast && <div className="max-w-sm rounded-lg border border-emerald-200 bg-white px-4 py-3 shadow-lg">
        <p className="font-bold text-emerald-800">Feedback recorded</p>
        <p className="mt-1 text-slate-700">You can view it under Submitted Feedback on the Dashboard.</p>
      </div>}
    </div>
    <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border border-[#d9dee6] bg-white px-6">
      <div className="flex items-center gap-3">
        <div className={`${bold} flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0b5bd3] text-sm text-white`}>AI</div>
        <p className="text-sm font-semibold">{view === 'dialog' ? `AI Tutor • ${mode}` : 'AI Tutor • My Oversight Impact Dashboard'}</p>
      </div>
      <button type="button" onClick={() => setMode(null)} className={`${focus} min-h-9 cursor-pointer rounded-md border border-[#d9dee6] bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50`}>Switch mode</button>
    </header>
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="shrink-0 border-r border-[#d9dee6] bg-white p-3 md:w-[220px] md:pt-4">
        <nav aria-label="Main navigation" className="flex flex-wrap gap-1 md:flex-col">
          <button aria-current={view === 'dialog' ? 'page' : undefined} onClick={() => go('dialog')} className={`${focus} min-h-11 rounded-md px-3 text-left text-sm font-semibold ${view === 'dialog' ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-50'}`}>Dialog Review</button>
          <button aria-current={view === 'dashboard' ? 'page' : view !== 'dialog' ? 'location' : undefined} onClick={() => go('dashboard')} className={`${focus} min-h-11 rounded-md px-3 text-left text-sm font-semibold ${view !== 'dialog' ? 'bg-[#eef4fd] text-[#0b5bd3]' : 'text-slate-600 hover:bg-slate-50'}`}>Dashboard</button>
        </nav>
      </aside>
      <div ref={content} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
    {view === 'dialog' ? <DialogReview key={mode} mode={mode} entries={entries} onSave={saveFeedback} /> : view === 'dashboard' ? <Dashboard go={go} entries={entries} /> : <>
      <header className="flex min-h-16 flex-wrap items-center gap-4 border-b border-[#e2e8f0] bg-white px-6 py-3">
        <Back go={go} /><h1 className="min-w-0 flex-1 text-sm"><span className="text-slate-600">My Impact &gt; </span><span className={bold}>{titles[view]}</span></h1>
        <Badge tone={view === 'resolution' ? 'green' : 'amber'}>{view === 'resolution' ? '✓ Fixed in AI (v2.4.1)' : 'In Review'}</Badge>
      </header>
      <main ref={main} tabIndex={-1} aria-label={titles[view]} className="p-5 outline-none lg:p-6">
        <ReportDetail pipeline={view === 'pipeline'} go={go} />
      </main>
    </>}
      </div>
    </div>
  </div>;
}
