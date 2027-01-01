import React from 'react';
import { RefreshCw } from 'lucide-react';
import { ScoreBar } from './Score';

const getSummary = ({ total, score, isSetComplete, isResuming }) => {
  const answered = score.correct + score.wrong;
  if (isSetComplete) return `Set complete. You got ${score.correct} of ${total} right. Your answers stay here to review.`;
  if (answered === 0) return `${total} ${total === 1 ? 'question' : 'questions'}`;
  const progress = `${answered} of ${total} answered, ${score.correct} correct`;
  return isResuming ? `Picking up where you left off: ${progress}` : progress;
};

/** What is being practised, how it is going, and starting over. */
export const PracticeHeader = ({
  name, total, score, isSetComplete, isResuming,
  canReset, isConfirmingReset, isResetting, onAskReset, onCancelReset, onReset,
}) => (
  <div className="mt-3">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
        <p className="mt-1 text-sm text-slate-500" role="status">{getSummary({ total, score, isSetComplete, isResuming })}</p>
      </div>
      {canReset && !isConfirmingReset && (
        <button onClick={onAskReset} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900">
          <RefreshCw className="h-4 w-4" /> Start over
        </button>
      )}
      {canReset && isConfirmingReset && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600">Clear your answers?</span>
          <button onClick={onReset} disabled={isResetting} className="min-h-11 rounded-xl bg-red-600 px-4 font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {isResetting ? 'Clearing…' : 'Yes, start over'}
          </button>
          <button onClick={onCancelReset} disabled={isResetting} className="min-h-11 rounded-xl border border-slate-300 px-4 font-medium text-slate-700 disabled:opacity-50">
            Cancel
          </button>
        </div>
      )}
    </div>
    <div className="mt-4">
      <ScoreBar correct={score.correct} incorrect={score.wrong} total={total} />
    </div>
  </div>
);
