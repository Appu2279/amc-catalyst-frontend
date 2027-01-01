import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark, Check, ChevronLeft, ChevronRight, Flame, PartyPopper, RotateCcw, X,
} from 'lucide-react';
import { ProtectedImage } from '@/components/ProtectedImage';
import { Lightbox } from '@/components/ui/Lightbox';
import { GRADES } from '@/utils/flashcardProgress';
import { LEVEL_LABELS, getCardImageSrc, getCategoryStyle } from './cardStyles';

// A card marked Difficult comes back after this many other cards.
const DIFFICULT_REPEAT_GAP = 6;

const GRADE_BUTTONS = [
  { grade: GRADES.KNOW, label: 'Know', icon: Check, className: 'bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-600' },
  { grade: GRADES.REVISE, label: 'Need revision', icon: RotateCcw, className: 'bg-amber-600 hover:bg-amber-700 dark:hover:bg-amber-600' },
  { grade: GRADES.DIFFICULT, label: 'Difficult', icon: Flame, className: 'bg-rose-600 hover:bg-rose-700 dark:hover:bg-rose-600' },
];

const ANSWER_SECTIONS = [
  { key: 'explanation', title: 'Why this is correct', className: 'border-slate-300 bg-slate-50' },
  { key: 'pearl', title: 'AMC pearl', className: 'border-violet-400 bg-violet-50' },
  { key: 'trap', title: 'Common trap', className: 'border-rose-400 bg-rose-50' },
  { key: 'exception', title: 'Important exception', className: 'border-amber-400 bg-amber-50' },
  { key: 'update', title: 'Guideline update', className: 'border-sky-400 bg-sky-50' },
];

const CardLabels = ({ card }) => (
  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
    <span className="font-bold text-slate-800">{card.subject}</span>
    <span>{card.topic}</span>
    <span className={`rounded-full px-2 py-0.5 font-semibold ${getCategoryStyle(card.category)}`}>{card.category}</span>
    <span>{LEVEL_LABELS[card.difficulty]}</span>
    {card.recall && <span>Recall topic: {card.recall.join(', ')}</span>}
  </div>
);

const getOptionClass = (option, card, pickedKey) => {
  if (!pickedKey) return 'border-slate-200 bg-white hover:border-brand-blue';
  if (option.key === card.correctOption) return 'border-emerald-500 bg-emerald-50 text-emerald-900';
  if (option.key === pickedKey) return 'border-rose-500 bg-rose-50 text-rose-900';
  return 'border-slate-200 bg-white text-slate-500';
};

const CardOptions = ({ card, pickedKey, onPick }) => (
  <div className="mt-5 grid gap-2">
    {card.options.map((option) => (
      <button
        key={option.key}
        disabled={Boolean(pickedKey)}
        onClick={() => onPick(option.key)}
        className={`flex gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${getOptionClass(option, card, pickedKey)}`}
      >
        <span className="font-bold">{option.key}.</span>
        <span className="flex-1">{option.text}</span>
        {pickedKey && option.key === card.correctOption && <Check className="h-5 w-5 text-emerald-600" aria-label="Correct answer" />}
        {pickedKey === option.key && option.key !== card.correctOption && <X className="h-5 w-5 text-rose-600" aria-label="Your answer" />}
      </button>
    ))}
  </div>
);

const CardAnswer = ({ card }) => (
  <div className="mt-5 space-y-3" aria-live="polite">
    <div className="rounded-xl border-l-4 border-emerald-500 bg-emerald-50 px-4 py-3">
      <p className="text-xs font-bold text-emerald-700">Correct answer</p>
      <p className="mt-1 font-semibold leading-relaxed text-slate-900">{card.answer}</p>
    </div>
    {ANSWER_SECTIONS.filter(({ key }) => card[key]).map(({ key, title, className }) => (
      <div key={key} className={`rounded-xl border-l-4 px-4 py-3 ${className}`}>
        <p className="text-xs font-bold text-slate-600">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-800">{card[key]}</p>
      </div>
    ))}
    {card.pearls && (
      <details className="rounded-xl border border-slate-200 px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">More AMC pearls ({card.pearls.length})</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          {card.pearls.map((pearl) => <li key={pearl}>{pearl}</li>)}
        </ul>
      </details>
    )}
    {card.guideline && <p className="text-xs leading-relaxed text-slate-500">Guideline: {card.guideline}</p>}
  </div>
);

/**
 * Works through a pile of cards: question, answer, then Know / Need revision /
 * Difficult. The pile is fixed when it starts; only Difficult cards are added
 * back in, a few cards later.
 *
 * Picking an option on an image card grades it (right = Know, wrong =
 * Difficult), so those cards only offer Next afterwards.
 */
export const CardPlayer = ({ title, cards, progress, onAnswer, onToggleBookmark, onExit }) => {
  const [queue, setQueue] = useState(cards);
  const [position, setPosition] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [pickedKey, setPickedKey] = useState(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const topRef = useRef(null);

  const card = queue[position];

  const moveTo = useCallback((nextPosition) => {
    setPosition(Math.max(0, nextPosition));
    setIsRevealed(false);
    setPickedKey(null);
    topRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const recordGrade = useCallback((grade) => {
    onAnswer(card.id, grade);
    setAnsweredCount((count) => count + 1);
    if (grade === GRADES.DIFFICULT) {
      const repeatAt = position + 1 + DIFFICULT_REPEAT_GAP;
      setQueue((prev) => [...prev.slice(0, repeatAt), card, ...prev.slice(repeatAt)]);
    }
  }, [card, onAnswer, position]);

  const gradeAndAdvance = useCallback((grade) => {
    recordGrade(grade);
    moveTo(position + 1);
  }, [recordGrade, moveTo, position]);

  const pickOption = (optionKey) => {
    setPickedKey(optionKey);
    setIsRevealed(true);
    recordGrade(optionKey === card.correctOption ? GRADES.KNOW : GRADES.DIFFICULT);
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!card || lightboxSrc || event.target.matches('input, textarea, select')) return;
      if (event.key === ' ') {
        // Space on a focused button or summary already means "press it".
        if (event.target.matches('button, summary')) return;
        event.preventDefault();
        setIsRevealed(true);
      } else if (event.key === 'ArrowRight' && position < queue.length - 1) moveTo(position + 1);
      else if (event.key === 'ArrowLeft' && position > 0) moveTo(position - 1);
      else if (isRevealed && !pickedKey && ['1', '2', '3'].includes(event.key)) {
        gradeAndAdvance(GRADE_BUTTONS[Number(event.key) - 1].grade);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, lightboxSrc, position, queue.length, isRevealed, pickedKey, moveTo, gradeAndAdvance]);

  const backButton = (
    <button onClick={onExit} className="flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
      <ChevronLeft className="h-4 w-4" /> Back
    </button>
  );

  if (!card) {
    return (
      <div className="mx-auto max-w-3xl">
        {backButton}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <PartyPopper className="mx-auto h-10 w-10 text-brand-violet" />
          <p className="mt-3 text-xl font-bold text-slate-900">{answeredCount > 0 ? 'Session complete' : 'Nothing to review here'}</p>
          {answeredCount > 0 && <p className="mt-1 text-sm text-slate-500">You answered {answeredCount} {answeredCount === 1 ? 'card' : 'cards'}.</p>}
          <button onClick={onExit} className="mt-5 rounded-lg bg-brand-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90">
            Back to flashcards
          </button>
        </div>
      </div>
    );
  }

  const isBookmarked = Boolean(progress.cards[card.id]?.isBookmarked);

  return (
    <div ref={topRef} className="mx-auto max-w-3xl scroll-mt-20">
      <div className="flex items-center justify-between gap-3">
        {backButton}
        <p className="text-sm tabular-nums text-slate-500"><strong className="text-slate-800">{title}</strong> · {position + 1} of {queue.length}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-brand-blue transition-[width]" style={{ width: `${(position / queue.length) * 100}%` }} />
      </div>

      <motion.article
        key={`${position}-${card.id}`}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7"
      >
        <CardLabels card={card} />
        {card.hasImage && (
          <div className="mt-4 flex justify-center">
            <ProtectedImage
              src={getCardImageSrc(card.id, isRevealed ? 'answer' : 'question')}
              alt={`Clinical image for this ${card.subject} question`}
              className="max-h-80 min-h-40 min-w-40 object-contain"
              onClick={setLightboxSrc}
            />
          </div>
        )}
        <p className="mt-5 text-lg font-semibold leading-relaxed text-slate-900 md:text-xl">{card.question}</p>
        {card.options && (!isRevealed || pickedKey) && <CardOptions card={card} pickedKey={pickedKey} onPick={pickOption} />}
        {isRevealed && <CardAnswer card={card} />}
      </motion.article>

      <div className="mt-4">
        {!isRevealed && (
          <button onClick={() => setIsRevealed(true)} className="w-full rounded-xl bg-brand-blue py-3 text-sm font-bold text-white hover:opacity-90">
            Reveal answer
          </button>
        )}
        {isRevealed && !pickedKey && (
          <div className="grid grid-cols-3 gap-2">
            {GRADE_BUTTONS.map(({ grade, label, icon: Icon, className }) => (
              <button key={grade} onClick={() => gradeAndAdvance(grade)} className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-sm font-bold text-white transition-colors ${className}`}>
                <Icon className="hidden h-4 w-4 sm:block" /> {label}
              </button>
            ))}
          </div>
        )}
        {pickedKey && (
          <button onClick={() => moveTo(position + 1)} className="w-full rounded-xl bg-brand-blue py-3 text-sm font-bold text-white hover:opacity-90">
            {position === queue.length - 1 ? 'Finish' : 'Next card'}
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
        <button onClick={() => moveTo(position - 1)} disabled={position === 0} className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-slate-100 disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <button onClick={() => onToggleBookmark(card.id)} aria-pressed={isBookmarked} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100">
          <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-brand-violet text-brand-violet' : ''}`} /> {isBookmarked ? 'Bookmarked' : 'Bookmark'}
        </button>
        <button onClick={() => moveTo(position + 1)} disabled={position === queue.length - 1} className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-slate-100 disabled:opacity-40">
          Skip <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 hidden text-center text-xs text-slate-400 md:block">Space to reveal · 1 Know · 2 Need revision · 3 Difficult · arrow keys to move</p>

      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
};
