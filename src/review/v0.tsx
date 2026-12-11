export const rejectionMode = { id: 'v0', title: 'Original Prototype', description: 'Unmodified prototype provided for the seminar.', questions: [], showDashboard: false, showLocalReviews: false, showFeedbackToast: false } as const;

export const rejectionTutorHint = 'Good plan — what is the behavior of each ratio q(x)/p(x) and p(x)/q(x) as |x| → ∞?';

export function RejectionProblem() {
  return <>
    <p>Let p be the standard Cauchy distribution with density</p>
    <div aria-label="p of x equals one divided by pi times one plus x squared" className="flex items-center justify-center gap-2 py-6 text-xl">
      <span className="italic">p(x) =</span><span className="inline-flex min-w-28 flex-col items-center leading-7"><span>1</span><span className="w-full border-t border-[#5f6368] text-center">π(1 + x²)</span></span><span>.</span>
    </div>
    <p>Moreover, let q be the density of the standard normal distribution, i.e.,</p>
    <div aria-label="q of x equals one divided by square root of two pi times e to the negative one half x squared" className="flex items-center justify-center gap-2 pb-8 pt-4 text-xl">
      <span className="italic">q(x) =</span><span className="inline-flex min-w-16 flex-col items-center leading-7"><span>1</span><span className="w-full border-t border-[#5f6368] text-center">√2π</span></span><span className="italic">e<sup>−½x²</sup>.</span>
    </div>
    <p>Show that rejection sampling allows one to sample from q using p as a proposal density, but not vice versa.</p>
  </>;
}

export function RejectionStudent() {
  return <>
    <p>For rejection sampling, if I want to sample from a target density f using a proposal density g, I need a finite constant M such that:</p>
    <p>f(x) ≤ M g(x)</p><p>for all x.</p><p>Equivalently, I need</p><p>{'supₓ f(x)/g(x) < ∞.'}</p><p>So I will check the ratios q(x)/p(x) and p(x)/q(x).</p>
  </>;
}

export function RejectionAnswer() {
  return <>
    <p>First I check q(x)/p(x):</p>
    <div><p>[1/√(2π) · e⁻ˣ²/²] / [1/(π(1 + x²))]</p><p>= √(π/2)(1 + x²)e⁻ˣ²/².</p><p>As |x| → ∞, the exponential term e⁻ˣ²/² goes to 0 much faster than the polynomial term (1 + x²) grows.</p><p>Therefore,</p><p>q(x)/p(x) → 0.</p></div>
  </>;
}
