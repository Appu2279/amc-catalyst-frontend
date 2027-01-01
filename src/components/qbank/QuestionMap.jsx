import React, { useRef } from 'react';
import { LayoutGrid } from 'lucide-react';
import { gsap, useGSAP, withMotion } from './motion';

const getCellState = (isCorrect) => {
  if (isCorrect === true) return { label: 'correct', className: 'border-right bg-right/15 text-(--color-right)' };
  if (isCorrect === false) return { label: 'incorrect', className: 'border-wrong bg-wrong/15 text-wrong' };
  return { label: 'not answered', className: 'border-slate-300 text-slate-600 hover:border-slate-500' };
};

/**
 * Every question in the set as a numbered cell, to see progress and jump
 * around. Always open beside the question on wide screens; behind a button on
 * narrow ones. With the incorrect filter on, cells keep their place in the
 * full set, so "47" means the same question in both views.
 */
export const QuestionMap = ({
  ids, answered, currentIdx, isOpen, onToggleOpen,
  isIncorrectOnly, incorrectPosition, incorrectCount, canFilterIncorrect, onToggleIncorrectOnly, onJump,
}) => {
  const mapRef = useRef(null);
  const currentResult = answered[ids[currentIdx]];
  const previousRef = useRef({ currentIdx, currentResult });

  // The cell pops when its question is answered, not when moving onto one
  // that already was.
  useGSAP(() => {
    const previous = previousRef.current;
    previousRef.current = { currentIdx, currentResult };
    const wasJustAnswered = previous.currentIdx === currentIdx && previous.currentResult === undefined && currentResult !== undefined;
    if (!wasJustAnswered) return;
    withMotion(() => gsap.from('[aria-current="true"]', { scale: 1.5, duration: 0.6, ease: 'back.out(3)' }));
  }, { scope: mapRef, dependencies: [currentIdx, currentResult] });

  return (
    <aside ref={mapRef} className="lg:sticky lg:top-4 lg:order-2" aria-label="Questions in this set">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 lg:hidden"
        >
          <LayoutGrid className="h-4 w-4" /> All questions
        </button>
        {canFilterIncorrect && (
          <button
            onClick={onToggleIncorrectOnly}
            aria-pressed={isIncorrectOnly}
            className={`min-h-11 rounded-xl border border-wrong px-4 text-sm font-medium lg:w-full ${
              isIncorrectOnly ? 'bg-wrong/20 text-slate-900' : 'text-wrong hover:bg-wrong/10'
            }`}
          >
            {isIncorrectOnly ? `Incorrect only: ${incorrectPosition} of ${incorrectCount}` : `Review ${incorrectCount} incorrect`}
          </button>
        )}
      </div>

      <div className={`mt-3 max-h-[50dvh] grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2 overflow-y-auto p-1 lg:grid lg:max-h-[65dvh] ${isOpen ? 'grid' : 'hidden'}`}>
        {ids.map((id, idx) => {
          if (isIncorrectOnly && answered[id] !== false) return null;
          const isCurrent = idx === currentIdx;
          const { label, className } = getCellState(answered[id]);
          return (
            <button
              key={id}
              onClick={() => onJump(idx)}
              aria-current={isCurrent}
              aria-label={`Question ${idx + 1}, ${label}`}
              className={`h-10 rounded-b-xl rounded-t-sm border text-sm font-medium ${className} ${isCurrent ? 'ring-2 ring-violet-700' : ''}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
