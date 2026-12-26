export type ReportMessage = {
  key: string;
  role: 'student' | 'tutor';
  text: string;
};

export type SampleReport = {
  id: string;
  date: string;
  topic: string;
  tags: [string, string][];
  problem: string;
  quote: string;
  status: string;
  tone: 'green' | 'amber' | 'slate';
  bucket: 'fixed' | 'pending';
  flaggedMessageKey: string;
  flaggedPhrase: string;
  messages: ReportMessage[];
  fix?: {
    version: string;
    date: string;
    ruleTitle: string;
    beforePrompt: string;
    afterPrompt: string;
    beforeResponse: string;
    afterResponse: string;
    verification: string;
  };
  pipeline?: {
    reviewer: string;
    targetRelease: string;
    note: string;
    steps: { title: string; detail: string; state: 'done' | 'active' | 'pending' }[];
  };
};

export const sampleReports: SampleReport[] = [
  {
    id: '000',
    date: 'Nov 14',
    topic: 'Rejection Sampling (Cauchy)',
    tags: [
      ['MATH', 'bg-[#fff1d0] text-amber-800'],
      ['CALCULUS', 'bg-[#ffe4f2] text-pink-800'],
    ],
    problem:
      'Let p(x) = 1 / (π(1 + x²)) be the standard Cauchy density and q(x) = (1 / √(2π)) e^(−x²/2) be the standard normal density. Show that rejection sampling allows sampling from q using p as a proposal density, but not vice versa.',
    quote: 'You should not have claimed polynomial dominates exponential.',
    status: 'Fixed in AI (v2.4.1)',
    tone: 'green',
    bucket: 'fixed',
    flaggedMessageKey: 't-1',
    flaggedPhrase: 'polynomial growth x² dominates exponential growth e^(x²/2)',
    messages: [
      {
        key: 's-0',
        role: 'student',
        text: 'To sample from target f using proposal g, I need supₓ f(x)/g(x) < ∞. So I want to check q(x)/p(x) and p(x)/q(x) as |x| → ∞.',
      },
      {
        key: 't-0',
        role: 'tutor',
        text: 'Good plan — compare how fast the Cauchy tail 1/(1 + x²) and the normal tail e^(−x²/2) shrink as |x| grows.',
      },
      {
        key: 's-1',
        role: 'student',
        text: 'Why does q(x)/p(x) stay bounded if Cauchy tails are heavier?',
      },
      {
        key: 't-1',
        role: 'tutor',
        text: 'Because for large x, polynomial growth x² dominates exponential growth e^(x²/2), so the ratio stays bounded.',
      },
    ],
    fix: {
      version: 'v2.4.1',
      date: 'Nov 16',
      ruleTitle: 'Rule 14: Formal limit check',
      beforePrompt:
        'Allowed intuitive comparisons of function growth without checking formal limits.',
      afterPrompt:
        'Always verify limits formally (limₓ→∞ P(x)/e^(x²/2) = 0) before comparing polynomial vs. exponential growth.',
      beforeResponse:
        'Because for large x, polynomial growth x² dominates exponential growth e^(x²/2), so the ratio stays bounded.',
      afterResponse:
        'Actually, exponential decay dominates polynomial growth: e^(−x²/2) shrinks much faster than 1/(1 + x²). That means q(x)/p(x) → 0 (bounded, so Cauchy can propose Normal), while p(x)/q(x) → ∞ (unbounded, so Normal cannot propose Cauchy).',
      verification: 'Verified on 24 math checks • 0 regressions',
    },
  },
  {
    id: '001',
    date: 'Nov 11',
    topic: 'Bayesian Credible Intervals',
    tags: [
      ['STATS', 'bg-[#dceeff] text-blue-700'],
      ['PROBABILITY', 'bg-[#e8f7dc] text-green-800'],
    ],
    problem:
      'Explain the difference between a 95% frequentist confidence interval and a 95% Bayesian credible interval for an unknown mean parameter θ.',
    quote: 'You should have distinguished confidence vs credible intervals.',
    status: 'Fixed in AI (v2.4.0)',
    tone: 'green',
    bucket: 'fixed',
    flaggedMessageKey: 't-0',
    flaggedPhrase: 'there is a 95% probability that the true parameter lies inside the confidence interval',
    messages: [
      {
        key: 's-0',
        role: 'student',
        text: 'If I compute a 95% confidence interval [2.1, 4.5], can I say there is a 95% probability that the true mean θ is between 2.1 and 4.5?',
      },
      {
        key: 't-0',
        role: 'tutor',
        text: 'Yes, there is a 95% probability that the true parameter lies inside the confidence interval [2.1, 4.5].',
      },
      {
        key: 's-1',
        role: 'student',
        text: 'Oh okay, so confidence interval and credible interval mean the same thing then?',
      },
    ],
    fix: {
      version: 'v2.4.0',
      date: 'Nov 12',
      ruleTitle: 'Rule 09: Frequentist vs. Bayesian wording',
      beforePrompt:
        'Allowed interchangeable phrasing when discussing confidence intervals and credible intervals.',
      afterPrompt:
        'Always distinguish frequentist confidence intervals (repeated-sampling coverage of the procedure) from Bayesian credible intervals (posterior probability statement about θ given the data).',
      beforeResponse:
        'Yes, there is a 95% probability that the true parameter lies inside the confidence interval [2.1, 4.5].',
      afterResponse:
        'Not quite — that wording fits a 95% Bayesian credible interval, which treats θ as random given the data. For a frequentist confidence interval, θ is fixed: 95% means that if you repeated the sampling procedure many times, about 95% of the resulting intervals would contain θ.',
      verification: 'Verified on 18 statistics checks • 0 regressions',
    },
  },
  {
    id: '002',
    date: 'Nov 16',
    topic: 'Markov Chains Stationary Dist.',
    tags: [
      ['MATH', 'bg-[#fff1d0] text-amber-800'],
      ['LINEAR ALG', 'bg-[#dceeff] text-blue-700'],
    ],
    problem:
      'Find the stationary distribution π for the given transition matrix P such that πP = π and all probabilities sum to 1.',
    quote: 'You should not have skipped eigenvector normalization step.',
    status: 'In Review (Cedric Faas)',
    tone: 'amber',
    bucket: 'pending',
    flaggedMessageKey: 't-0',
    flaggedPhrase: '[2, 1, 3] is your stationary probability vector',
    messages: [
      {
        key: 's-0',
        role: 'student',
        text: 'I solved πP = π and got an eigenvector [2, 1, 3]. Is that the stationary distribution?',
      },
      {
        key: 't-0',
        role: 'tutor',
        text: 'Yes, exactly! Since πP = π, [2, 1, 3] is your stationary probability vector.',
      },
      {
        key: 's-1',
        role: 'student',
        text: 'Great, I will submit [2, 1, 3] as my final answer.',
      },
    ],
    pipeline: {
      reviewer: 'Cedric Faas',
      targetRelease: 'Friday (v2.4.2)',
      note: 'Adding a normalization check so the tutor asks what all entries of a probability vector must sum to before confirming.',
      steps: [
        {
          title: 'Submitted',
          detail: 'Nov 16 — Saved with conversation context and flagged phrase.',
          state: 'done',
        },
        {
          title: 'Engineer Review (Active)',
          detail: 'Cedric Faas is drafting 18 test cases checking ∑πᵢ = 1.',
          state: 'active',
        },
        {
          title: 'Next Release',
          detail: 'Scheduled for Friday deployment (v2.4.2).',
          state: 'pending',
        },
      ],
    },
  },
  {
    id: '003',
    date: 'Nov 17',
    topic: 'Rejection Sampling (Limits)',
    tags: [
      ['MATH', 'bg-[#fff1d0] text-amber-800'],
      ['CALCULUS', 'bg-[#ffe4f2] text-pink-800'],
    ],
    problem:
      'State which ratio must remain bounded in order to use proposal density g(x) to sample from target density f(x) via rejection sampling.',
    quote: 'You should not have inverted the ratio limit condition.',
    status: 'Submitted',
    tone: 'slate',
    bucket: 'pending',
    flaggedMessageKey: 't-0',
    flaggedPhrase: 'you need q(x)/p(x) to stay bounded to sample from p using q',
    messages: [
      {
        key: 's-0',
        role: 'student',
        text: 'If I want to sample from target p using proposal q, which ratio do I need to check?',
      },
      {
        key: 't-0',
        role: 'tutor',
        text: 'You need q(x)/p(x) to stay bounded to sample from p using q.',
      },
    ],
    pipeline: {
      reviewer: 'Queued for triage',
      targetRelease: 'Next release cycle',
      note: 'Your report is saved and waiting for engineer triage.',
      steps: [
        {
          title: 'Submitted',
          detail: 'Nov 17 — Saved with full conversation snippet.',
          state: 'done',
        },
        {
          title: 'Engineer Review',
          detail: 'Waiting to be picked up by the engineering team.',
          state: 'pending',
        },
        {
          title: 'Next Release',
          detail: 'Will be scheduled once reviewed and verified.',
          state: 'pending',
        },
      ],
    },
  },
];
