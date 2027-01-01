import React, { useRef } from 'react';
import {
  Bookmark, Check, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { ProtectedImage } from '@/components/ProtectedImage';
import { ExplanationText } from './ExplanationText';
import { gsap, useGSAP, withMotion } from './motion';

const byKey = (a, b) => a.option_key.localeCompare(b.option_key);

const getQuestionImages = (question) => {
  if (question.question_images?.length) return question.question_images;
  return question.question_image ? [question.question_image] : [];
};

const OPTION_STYLES = {
  open: { box: 'border-slate-300 enabled:hover:border-violet-700 enabled:hover:bg-violet-50', key: 'bg-slate-200 text-slate-700' },
  picked: { box: 'border-violet-700 bg-violet-50', key: 'bg-brand-violet text-white' },
  correct: { box: 'border-right bg-right/10', key: 'bg-right text-white dark:text-slate-50' },
  incorrect: { box: 'border-wrong bg-wrong/10', key: 'bg-wrong text-white dark:text-slate-50' },
  other: { box: 'border-slate-200', key: 'bg-slate-200 text-slate-600' },
};

const getOptionState = ({ isSelected, revealed }) => {
  if (!revealed) return isSelected ? 'picked' : 'open';
  if (revealed.is_correct) return 'correct';
  return isSelected ? 'incorrect' : 'other';
};

/** One answer option. Once the question is answered, its explanation opens inside it. */
const Option = ({ option, revealed, isSelected, isDisabled, onSelect, onOpenImage }) => {
  const state = getOptionState({ isSelected, revealed });
  const styles = OPTION_STYLES[state];
  return (
    <li data-option={state} className={`overflow-hidden rounded-2xl border transition-colors ${styles.box}`}>
      <button onClick={onSelect} disabled={isDisabled} className="flex w-full items-start gap-3 rounded-2xl p-4 text-left enabled:cursor-pointer">
        <span data-key className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-b-lg rounded-t-xs text-sm font-semibold ${styles.key}`}>{option.option_key}</span>
        <span className="flex-1 pt-0.5 font-medium text-slate-900">{option.option_text}</span>
        {state === 'correct' && <Check className="mt-0.5 h-5 w-5 shrink-0 text-(--color-right)" aria-label="Correct answer" />}
        {state === 'incorrect' && <X className="mt-0.5 h-5 w-5 shrink-0 text-wrong" aria-label="Your answer" />}
      </button>
      {(revealed?.explanation || revealed?.option_image) && (
        <div data-explanation>
          <div className="space-y-3 pb-4 pl-14 pr-4 text-sm text-slate-600">
            {revealed.option_image && (
              <ProtectedImage
                src={revealed.option_image}
                alt={`Option ${option.option_key}`}
                className="max-h-48 max-w-full rounded-lg object-contain"
                onClick={onOpenImage}
              />
            )}
            {revealed.explanation && <ExplanationText text={revealed.explanation} />}
          </div>
        </div>
      )}
    </li>
  );
};

export const QuestionCard = ({
  question, number, direction, selectedId, isChecking, isLoadingReview, isReviewing, result,
  isBookmarked, onToggleBookmark, onSelect, onOpenImage, onPrevious, onNext, onFinish, finishLabel,
}) => {
  const cardRef = useRef(null);
  const options = [...(question.options ?? [])].sort(byKey);
  const revealedById = Object.fromEntries((result?.options ?? []).map((option) => [option.id, option]));
  const correctKey = result?.options?.find((option) => option.is_correct)?.option_key;

  useGSAP(() => withMotion(() => {
    gsap.from('[data-slide]', { x: direction * 48, autoAlpha: 0, duration: 0.4, ease: 'power3.out', stagger: 0.05, clearProps: 'all' });
  }), { scope: cardRef });

  // The reveal plays once, as the answer comes back. Questions answered on an
  // earlier visit open already revealed.
  const isJustAnswered = Boolean(result) && !isReviewing;
  useGSAP(() => {
    if (!isJustAnswered) return;
    withMotion(() => {
      const timeline = gsap.timeline();
      if (!result.is_correct) timeline.from('[data-option="incorrect"]', { x: -10, duration: 0.5, ease: 'elastic.out(1.2, 0.25)' });
      timeline
        .from('[data-option="correct"] [data-key]', { scale: 1.8, duration: 0.5, ease: 'back.out(2.5)' }, 0.1)
        .from('[data-explanation]', { height: 0, autoAlpha: 0, duration: 0.45, ease: 'power2.out', stagger: 0.06 }, 0.25)
        .from('[data-key-point]', { y: 16, autoAlpha: 0, duration: 0.4, ease: 'power2.out' }, '-=0.2');
    });
  }, { scope: cardRef, dependencies: [isJustAnswered] });

  const answerImages = result?.answer_images ?? [];

  return (
    <article ref={cardRef} className="min-w-0">
      <div data-slide>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">Question {number}</span>
            {question.topic?.name && <span className="ml-3">{question.topic.name}</span>}
          </p>
          <button
            onClick={onToggleBookmark}
            aria-pressed={isBookmarked}
            className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-slate-100 ${isBookmarked ? 'text-violet-700' : 'text-slate-500'}`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} /> {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>
        <h2 className="mt-2 max-w-[65ch] text-lg font-medium leading-relaxed text-slate-900 md:text-xl md:leading-relaxed">{question.question_text}</h2>
        {getQuestionImages(question).map((src, i) => (
          <div key={src} className="mt-4">
            <ProtectedImage src={src} alt={`Question image ${i + 1}`} className="max-h-72 max-w-full rounded-xl object-contain" onClick={onOpenImage} />
          </div>
        ))}
      </div>

      <p data-slide className="mt-5 min-h-6 text-sm font-medium" aria-live="polite">
        {!result && <span className="text-slate-500">{isLoadingReview ? 'Loading your earlier answer…' : 'Choose an answer to see every explanation.'}</span>}
        {result?.is_correct && <span className="text-(--color-right)">{isReviewing ? 'You got this right earlier.' : 'Correct.'}</span>}
        {result && !result.is_correct && <span className="text-wrong">{isReviewing ? 'You missed this earlier.' : 'Not quite.'} The answer is {correctKey}.</span>}
      </p>

      <ul data-slide className="mt-3 space-y-3">
        {options.map((option) => (
          <Option
            key={option.id}
            option={option}
            revealed={revealedById[option.id]}
            isSelected={option.id === selectedId}
            isDisabled={isChecking || isLoadingReview || Boolean(result)}
            onSelect={() => onSelect(option.id)}
            onOpenImage={onOpenImage}
          />
        ))}
      </ul>

      {(result?.explanation || answerImages.length > 0) && (
        <section data-key-point className="mt-5 rounded-2xl bg-violet-100 p-5">
          <h3 className="text-sm font-semibold text-violet-800">Remember this</h3>
          {answerImages.map((src, i) => (
            <div key={src} className="mt-3">
              <ProtectedImage src={src} alt={`Answer image ${i + 1}`} className="max-h-64 max-w-full rounded-lg object-contain" onClick={onOpenImage} />
            </div>
          ))}
          {result.explanation && <ExplanationText text={result.explanation} className="mt-1 text-slate-900" />}
        </section>
      )}

      {/* Stays in reach however long the explanations run; above the tab bar on phones. */}
      <div className="sticky bottom-16 mt-6 flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 py-3 dark:bg-(--background) md:bottom-0">
        <button onClick={onPrevious} disabled={!onPrevious} className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-medium text-slate-600 enabled:hover:bg-slate-100 disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        {!result && (
          <button onClick={onNext} disabled={!onNext} className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-medium text-slate-600 enabled:hover:bg-slate-100 disabled:opacity-40">
            Skip <ChevronRight className="h-4 w-4" />
          </button>
        )}
        {result && (
          <button onClick={onNext ?? onFinish} className="min-h-11 rounded-xl bg-brand-violet px-6 text-sm font-semibold text-white hover:bg-brand-violet-hover">
            {onNext ? 'Next question' : finishLabel}
          </button>
        )}
      </div>
    </article>
  );
};
