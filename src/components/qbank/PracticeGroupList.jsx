import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Lock, RotateCcw } from 'lucide-react';
import { gsap, useGSAP, withMotion } from './motion';
import { TubeFill } from './Score';

const getActionLabel = ({ answered_count: answered, available_count: available }) => {
  if (answered === 0) return 'Start';
  return answered >= available ? 'Review' : 'Continue';
};

const getStatus = (row, hasPlan) => {
  const { question_count: total, available_count: available, answered_count: answered, correct_count: correct } = row;
  const questions = `${total} ${total === 1 ? 'question' : 'questions'}`;
  if (available > 0 && available < total && !hasPlan) return `${questions}, ${available} free to try`;
  if (answered === 0) return questions;
  return `${answered} of ${available} answered, ${correct} correct`;
};

/** Subjects or topics to practise, each with its own tube and what to do next. */
export const PracticeGroupList = ({ rows, hasPlan }) => {
  const listRef = useRef(null);

  useGSAP(() => withMotion(() => {
    gsap.from('[data-fill]', { scaleY: 0, transformOrigin: 'bottom', duration: 0.8, ease: 'power2.inOut', stagger: { amount: 0.4 } });
  }), { scope: listRef });

  return (
    <ul ref={listRef} className="mt-6 grid gap-x-10 border-t border-slate-200 lg:grid-cols-2">
      {rows.map((row) => {
        const incorrect = row.answered_count - row.correct_count;
        const isLocked = row.available_count === 0;
        const isInProgress = row.answered_count > 0 && row.answered_count < row.available_count;
        return (
          <li key={row.id} className="flex items-center gap-4 border-b border-slate-200 py-4">
            <span className="relative h-14 w-6 shrink-0 overflow-hidden rounded-b-full border-2 border-t-4 border-slate-300 bg-slate-100/60" aria-hidden="true">
              <TubeFill group={row} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-slate-900">{row.name}</h3>
              <p className="mt-0.5 text-sm text-slate-500">{getStatus(row, hasPlan)}</p>
              {row.note && <p className="mt-0.5 text-sm text-slate-500">{row.note}</p>}
              {!isLocked && row.onRedoIncorrect && incorrect > 0 && (
                <button onClick={row.onRedoIncorrect} className="-ml-2 flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-wrong hover:bg-wrong/10">
                  <RotateCcw className="h-4 w-4" /> Redo {incorrect} incorrect
                </button>
              )}
            </div>
            {isLocked ? (
              <Link to="/pricing" aria-label={`Unlock ${row.name} with a plan`} className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-900 hover:border-violet-700">
                <Lock className="h-4 w-4" /> Unlock
              </Link>
            ) : (
              <button
                onClick={row.onOpen}
                aria-label={`${getActionLabel(row)}: ${row.name}`}
                className={`min-h-11 shrink-0 rounded-xl px-5 text-sm font-semibold transition-colors ${
                  isInProgress
                    ? 'bg-brand-violet text-white hover:bg-brand-violet-hover'
                    : 'border border-slate-300 text-slate-900 hover:border-violet-700'
                }`}
              >
                {getActionLabel(row)}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
