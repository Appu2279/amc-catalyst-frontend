import React from 'react';

const toPercent = (count, total) => `${total ? (count / total) * 100 : 0}%`;

/** The liquid in a tube: right answers settle at the bottom, wrong ones above. */
export const TubeFill = ({ group }) => {
  const { available_count: total, answered_count: answered, correct_count: correct } = group;
  const incorrect = answered - correct;
  return (
    <span data-fill className="absolute inset-0 flex flex-col-reverse">
      {correct > 0 && <span className="w-full border-t-2 border-white/60 bg-linear-to-t from-right/40 to-right/90" style={{ height: toPercent(correct, total) }} />}
      {incorrect > 0 && <span className="w-full border-t-2 border-white/60 bg-linear-to-t from-wrong/50 to-wrong/90" style={{ height: toPercent(incorrect, total) }} />}
    </span>
  );
};

export const ScoreBar = ({ correct, incorrect, total }) => (
  <div className="flex h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
    <div className="bg-right transition-[width] duration-500 motion-reduce:transition-none" style={{ width: toPercent(correct, total) }} />
    <div className="bg-wrong transition-[width] duration-500 motion-reduce:transition-none" style={{ width: toPercent(incorrect, total) }} />
  </div>
);

export const ScoreLegend = () => (
  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500" aria-hidden="true">
    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-right" /> Correct</span>
    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-wrong" /> Incorrect</span>
  </div>
);
