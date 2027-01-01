import React, { useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';

// Full class strings so Tailwind keeps them.
const STEP_STYLES = {
  start: { label: 'Start', className: 'border-indigo-300 bg-indigo-50', labelClass: 'text-indigo-700' },
  action: { label: 'Action', className: 'border-teal-300 bg-teal-50', labelClass: 'text-teal-700' },
  decision: { label: 'Decision', className: 'border-violet-300 bg-violet-50', labelClass: 'text-violet-700' },
  emergency: { label: 'Emergency', className: 'border-rose-300 bg-rose-50', labelClass: 'text-rose-700' },
  exception: { label: 'Exception', className: 'border-amber-300 bg-amber-50', labelClass: 'text-amber-700' },
  outcome: { label: 'Outcome', className: 'border-emerald-300 bg-emerald-50', labelClass: 'text-emerald-700' },
};

/** Clinical decision pathways: left to right on a computer, top to bottom on a phone. */
export const FlowchartList = ({ flowcharts }) => {
  const [subject, setSubject] = useState('');
  const subjects = [...new Set(flowcharts.map((f) => f.subject))];
  const visible = flowcharts.filter((f) => !subject || f.subject === subject);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Clinical flowcharts</h1>
      <p className="mt-1 text-sm text-slate-500">Step-by-step decision pathways, each with its guideline or main source.</p>
      <select
        aria-label="Filter flowcharts by subject"
        value={subject}
        onChange={(event) => setSubject(event.target.value)}
        className="mt-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
      >
        <option value="">All subjects ({flowcharts.length})</option>
        {subjects.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>

      <div className="mt-4 space-y-4">
        {visible.map((flowchart) => (
          <section key={flowchart.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">{flowchart.title}</h2>
            <p className="text-xs text-slate-500">{flowchart.subject}</p>
            <ol className="mt-4 flex flex-col gap-2 md:flex-row md:items-stretch md:overflow-x-auto md:pb-2">
              {flowchart.steps.map((step, index) => {
                const style = STEP_STYLES[step.type];
                return (
                  <li key={`${index}-${step.heading}`} className="flex flex-col items-center gap-2 md:flex-row">
                    {index > 0 && (
                      <>
                        <ArrowDown className="h-4 w-4 shrink-0 text-slate-400 md:hidden" aria-hidden="true" />
                        <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 md:block" aria-hidden="true" />
                      </>
                    )}
                    <div className={`h-full w-full rounded-xl border p-3 md:w-44 ${style.className}`}>
                      <p className={`text-xs font-semibold ${style.labelClass}`}>{style.label}</p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">{step.heading}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">{step.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-xs text-slate-500">Reference: {flowchart.reference}</p>
          </section>
        ))}
      </div>
    </div>
  );
};
