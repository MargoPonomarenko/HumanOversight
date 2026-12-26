import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SampleReport } from './reportData';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ef2] focus-visible:ring-offset-1';

function highlightPhrase(text: string, phrase: string, tone: 'red' | 'green'): ReactNode {
  if (!phrase) return text;
  const idx = text.indexOf(phrase);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark
        className={`rounded px-1 py-0.5 font-medium ${
          tone === 'red'
            ? 'bg-red-100 text-red-900 ring-1 ring-red-300'
            : 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300'
        }`}
      >
        {text.slice(idx, idx + phrase.length)}
      </mark>
      {text.slice(idx + phrase.length)}
    </>
  );
}

export function ConversationReportView({
  report,
  onBack,
}: {
  report: SampleReport;
  onBack: () => void;
}) {
  const [bubbleMode, setBubbleMode] = useState<'after' | 'before'>('after');
  const flaggedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBubbleMode('after');
    const timer = window.setTimeout(() => {
      flaggedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [report.id]);

  const isFixed = report.bucket === 'fixed' && !!report.fix;

  return (
    <main className="grid min-h-full min-w-0 bg-[#f4f6f9] xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* Left: Conversation view scrolled to the flagged/fixed part */}
      <div className="min-w-0 px-4 py-6 md:px-6 2xl:px-10">
        <article className="mx-auto max-w-[920px] overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
          {/* Status banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 text-xs ${
              isFixed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span>{isFixed ? '✓ Mistake fixed in conversation' : '⏳ Waiting for fix'}</span>
              <span className="font-normal opacity-80">• #RPT-{report.id} ({report.date})</span>
            </div>
            <button
              type="button"
              onClick={() => flaggedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className={`${focusRing} cursor-pointer rounded-md border border-current/20 bg-white/80 px-2.5 py-1 font-semibold hover:bg-white`}
            >
              Jump to flagged part ↓
            </button>
          </div>

          {/* Problem card */}
          <section className="border-b-[3px] border-[#e8eaed] p-5 lg:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#3f444a]">{report.topic}</h2>
              {report.tags.map(([label, color]) => (
                <span key={label} className={`${color} rounded-sm px-1.5 py-0.5 text-xs font-semibold`}>
                  {label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-sm leading-6 text-[#5f6368]">{report.problem}</p>
          </section>

          {/* Conversation messages */}
          <section aria-label="Conversation with flagged feedback" className="space-y-5 p-5 lg:p-6">
            {report.messages.map(msg => {
              const isStudent = msg.role === 'student';
              const isFlagged = msg.key === report.flaggedMessageKey;

              if (!isFlagged) {
                return (
                  <div
                    key={msg.key}
                    className={`flex w-full flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`w-full md:w-[84%] ${
                        isStudent
                          ? 'rounded-[14px] bg-[#087cfa] px-[18px] py-4 text-sm leading-[1.6] text-white'
                          : 'rounded-lg bg-[#f4f6f9] px-[18px] py-4 text-[15px] leading-[1.55] text-[#3f444a]'
                      }`}
                    >
                      <p>{msg.text}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.key}
                  ref={flaggedRef}
                  className="w-full space-y-3 scroll-mt-24"
                >
                  {/* Flagged AI message with Before/After toggle */}
                  <div className="flex w-full flex-col items-start">
                    <div
                      className={`w-full rounded-xl border-2 p-[18px] md:w-[92%] ${
                        isFixed
                          ? bubbleMode === 'after'
                            ? 'border-emerald-400 bg-emerald-50/60'
                            : 'border-red-300 bg-red-50/60'
                          : 'border-amber-400 bg-amber-50/60'
                      }`}
                    >
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isFixed
                              ? bubbleMode === 'after'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-red-600 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {isFixed
                            ? bubbleMode === 'after'
                              ? `✓ Fixed AI Response (${report.fix!.version})`
                              : 'Before Fix (Original Mistake)'
                            : 'Flagged AI Response'}
                        </span>

                        {isFixed && (
                          <div className="inline-flex rounded-lg border border-[#d9e2ef] bg-white p-0.5 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => setBubbleMode('before')}
                              className={`${focusRing} cursor-pointer rounded-md px-2.5 py-1 transition ${
                                bubbleMode === 'before'
                                  ? 'bg-red-100 text-red-800'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              Before fix
                            </button>
                            <button
                              type="button"
                              onClick={() => setBubbleMode('after')}
                              className={`${focusRing} cursor-pointer rounded-md px-2.5 py-1 transition ${
                                bubbleMode === 'after'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              After fix
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-[15px] leading-[1.6] text-slate-900">
                        {isFixed
                          ? bubbleMode === 'after'
                            ? report.fix!.afterResponse
                            : highlightPhrase(report.fix!.beforeResponse, report.flaggedPhrase, 'red')
                          : highlightPhrase(msg.text, report.flaggedPhrase, 'red')}
                      </p>
                    </div>
                  </div>

                  {/* Inline What Was Fixed / Review Status Card */}
                  {isFixed && report.fix && (
                    <div className="w-full space-y-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-2xs md:w-[92%]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">What Was Fixed</h3>
                        <span className="text-xs font-semibold text-emerald-700">
                          {report.fix.ruleTitle} • {report.fix.date}
                        </span>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs leading-5">
                          <p className="font-bold uppercase text-red-700">Before (Old Prompt)</p>
                          <p className="mt-1 text-red-900">{report.fix.beforePrompt}</p>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-5">
                          <p className="font-bold uppercase text-emerald-800">After (Updated Prompt)</p>
                          <p className="mt-1 text-emerald-950">{report.fix.afterPrompt}</p>
                        </div>
                      </div>

                      <p className="text-xs font-medium text-emerald-700">
                        ✓ {report.fix.verification}
                      </p>
                    </div>
                  )}

                  {!isFixed && report.pipeline && (
                    <div className="w-full space-y-3 rounded-xl border border-amber-200 bg-white p-4 shadow-2xs md:w-[92%]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">Review Progress</h3>
                        <span className="text-xs font-semibold text-amber-700">
                          Target: {report.pipeline.targetRelease}
                        </span>
                      </div>
                      <ol className="space-y-2.5">
                        {report.pipeline.steps.map((step, i) => (
                          <li key={step.title} className="flex items-start gap-2.5 text-xs">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-bold ${
                                step.state === 'done'
                                  ? 'bg-[#10b981] text-white'
                                  : step.state === 'active'
                                    ? 'bg-[#0b5bd3] text-white'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {step.state === 'done' ? '✓' : i + 1}
                            </span>
                            <div>
                              <p className="font-semibold text-slate-900">{step.title}</p>
                              <p className="text-slate-600">{step.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                      <p className="rounded-md bg-[#f8fafc] px-3 py-2 text-xs text-slate-600">
                        {report.pipeline.note}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </article>
      </div>

      {/* Right sidebar: concise feedback context */}
      <aside className="flex min-w-0 flex-col gap-4 border-t border-[#e2e8f0] bg-white p-5 xl:border-l xl:border-t-0">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Feedback #{report.id}
          </p>
          <h2 className="mt-1 text-base font-bold text-slate-900">{report.topic}</h2>
          <p className="mt-0.5 text-xs text-slate-500">Submitted {report.date}</p>
        </div>

        <section className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 text-xs">
          <p className="font-bold text-slate-700">Your feedback</p>
          <p className="mt-1.5 leading-5 text-slate-800">"{report.quote}"</p>
        </section>

        <section className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 text-xs">
          <p className="font-bold text-slate-700">Flagged phrase</p>
          <p className="mt-1.5 rounded border-l-2 border-red-400 bg-red-50/70 px-2.5 py-1.5 italic text-red-900">
            "{report.flaggedPhrase}"
          </p>
        </section>

        <section className="rounded-xl border border-[#e2e8f0] bg-white p-3.5 text-xs">
          <p className="font-bold text-slate-700">Status</p>
          <p className={`mt-1 font-semibold ${isFixed ? 'text-emerald-700' : 'text-amber-700'}`}>
            {report.status}
          </p>
          <p className="mt-1 text-slate-500">
            {isFixed
              ? 'Use the Before fix / After fix toggle on the highlighted message to compare.'
              : 'Your feedback is linked directly to the highlighted message on the left.'}
          </p>
        </section>

        <button
          type="button"
          onClick={onBack}
          className={`${focusRing} mt-auto min-h-10 cursor-pointer rounded-lg bg-[#0b5bd3] px-4 text-xs font-bold text-white hover:bg-blue-800`}
        >
          ← Back to Dashboard
        </button>
      </aside>
    </main>
  );
}
