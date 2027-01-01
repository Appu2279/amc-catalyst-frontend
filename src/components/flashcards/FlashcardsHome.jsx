import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CheckCircle2, Flame, Lock, Sparkles,
} from 'lucide-react';
import { ProtectedImage } from '@/components/ProtectedImage';
import {
  DAILY_GOAL, addDays, getMinutesFor, getStreak, getToday, getTodayCount, isCardKnown,
} from '@/utils/flashcardProgress';
import { ProgressRing } from './ProgressRing';
import { getCardImageSrc } from './cardStyles';
import { getSubjectColor } from './subjectColors';

const WEAK_TOPIC_LIMIT = 6;
const UPCOMING_DAYS = 7;

/** The same card for everyone all day, and a different one tomorrow. */
const pickForToday = (cards) => {
  const dayNumber = Math.floor(Date.parse(getToday()) / 86_400_000);
  return cards[dayNumber % cards.length];
};

const getWeakTopics = (cards, progress) => {
  const missesByTopic = {};
  for (const card of cards) {
    const missed = progress.cards[card.id]?.missedCount ?? 0;
    if (!missed || isCardKnown(progress, card.id)) continue;
    const key = `${card.subject} · ${card.topic}`;
    missesByTopic[key] = (missesByTopic[key] ?? 0) + missed;
  }
  return Object.entries(missesByTopic).sort((a, b) => b[1] - a[1]).slice(0, WEAK_TOPIC_LIMIT).map(([topic]) => topic);
};

const TodayPanel = ({ progress, dueCount, newCount, onStartDaily }) => {
  const streak = getStreak(progress);
  const todayCount = getTodayCount(progress);
  const isGoalMet = todayCount >= DAILY_GOAL;
  const sessionSize = dueCount + newCount;

  return (
    <section className="theme-fixed flex flex-wrap items-center gap-x-8 gap-y-5 rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-brand-blue p-5 text-white md:p-6">
      <div className="flex items-center gap-3">
        <Flame className={`h-8 w-8 ${streak > 0 ? 'fill-amber-300/40 text-amber-300' : 'text-white/60'}`} />
        <p><span className="block text-2xl font-black leading-none tabular-nums">{streak}</span><span className="text-xs text-white/80">day streak</span></p>
      </div>
      <div className="flex items-center gap-3">
        <ProgressRing value={todayCount / DAILY_GOAL} size={52} strokeWidth={5} colorClass="text-white" trackClass="stroke-white/25">
          {isGoalMet ? <CheckCircle2 className="h-5 w-5" /> : <span className="text-[11px] font-bold tabular-nums">{todayCount}/{DAILY_GOAL}</span>}
        </ProgressRing>
        <p className="text-sm font-bold">{isGoalMet ? 'Daily goal done' : "Today's goal"}</p>
      </div>
      <div className="min-w-[200px] flex-1">
        <p className="text-lg font-bold">{sessionSize > 0 ? 'Daily revision' : 'All caught up'}</p>
        <p className="text-sm text-white/80">
          {sessionSize > 0
            ? `${dueCount} due and ${newCount} new, about ${getMinutesFor(sessionSize)} min`
            : 'Nothing is due. Pick a subject below to keep going.'}
        </p>
      </div>
      {sessionSize > 0 && (
        <button onClick={onStartDaily} className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-700 hover:bg-violet-50">
          Start revision <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </section>
  );
};

const UpgradeBanner = ({ sampleCount }) => (
  <div className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="flex items-start gap-2 text-sm text-slate-700">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-violet" />
      <span><strong className="text-slate-900">The full deck comes with a plan.</strong> You can try {sampleCount} cards and a flowchart for free.</span>
    </p>
    <Link to="/pricing" className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-violet px-4 py-2 text-sm font-bold text-white hover:bg-brand-violet-hover">
      Unlock all <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  </div>
);

const UpcomingReviews = ({ cards, progress }) => {
  const days = Array.from({ length: UPCOMING_DAYS }, (_, i) => addDays(getToday(), i + 1));
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-bold text-slate-900">Upcoming reviews</h2>
      <ol className="mt-3 grid grid-cols-7 gap-1.5 text-center">
        {days.map((day) => (
          <li key={day} className="rounded-lg bg-slate-50 py-2">
            <span className="block text-xs text-slate-500">{new Date(`${day}T00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>
            <span className="font-bold tabular-nums text-slate-800">{cards.filter((c) => progress.cards[c.id]?.dueOn === day).length}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export const FlashcardsHome = ({ deck, progress, dueCount, newCount, onStartDaily, onStart, onOpenSubject }) => {
  const { cards, subjects } = deck;
  const trapOfTheDay = pickForToday(cards.filter((c) => c.trap && !c.hasImage && c.difficulty >= 2));
  const imageOfTheDay = pickForToday(cards.filter((c) => c.hasImage));
  const weakTopics = getWeakTopics(cards, progress);
  const totalCount = subjects.reduce((sum, subject) => sum + subject.card_count, 0);
  const knownCount = cards.filter((c) => isCardKnown(progress, c.id)).length;

  return (
    <div className="space-y-5">
      <TodayPanel progress={progress} dueCount={dueCount} newCount={newCount} onStartDaily={onStartDaily} />
      {!deck.has_access && <UpgradeBanner sampleCount={cards.length} />}

      <div className="grid gap-5 lg:grid-cols-2">
        {trapOfTheDay && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">AMC trap of the day</h2>
            <p className="mt-1 text-xs text-slate-500">{trapOfTheDay.subject} · {trapOfTheDay.topic}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-800">{trapOfTheDay.question}</p>
            <button onClick={() => onStart('Trap of the day', [trapOfTheDay])} className="mt-4 rounded-lg bg-brand-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90">Answer it</button>
          </section>
        )}
        {imageOfTheDay && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-slate-900">Image challenge of the day</h2>
            <div className="mt-3 flex gap-4">
              <ProtectedImage src={getCardImageSrc(imageOfTheDay.id, 'question')} alt="" className="h-28 w-28 object-contain" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-4 text-sm leading-relaxed text-slate-800">{imageOfTheDay.question}</p>
                <button onClick={() => onStart('Image challenge', [imageOfTheDay])} className="mt-3 rounded-lg bg-brand-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90">Take the challenge</button>
              </div>
            </div>
          </section>
        )}
        <UpcomingReviews cards={cards} progress={progress} />
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Weak topics</h2>
          {weakTopics.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {weakTopics.map((topic) => <li key={topic} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">{topic}</li>)}
            </ul>
          ) : <p className="mt-3 text-sm text-slate-500">Topics appear here after you mark cards as Need revision or Difficult.</p>}
        </section>
      </div>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Subjects</h2>
          <p className="text-sm tabular-nums text-slate-500">{knownCount} of {totalCount} cards known</p>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject, index) => {
            const subjectCards = cards.filter((c) => c.subject === subject.name);
            const known = subjectCards.filter((c) => isCardKnown(progress, c.id)).length;
            return (
              <button key={subject.name} onClick={() => onOpenSubject(subject.name)} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400">
                <ProgressRing value={known / subject.card_count} size={44} strokeWidth={4} colorClass={getSubjectColor(index).ring}>
                  {subjectCards.length === 0
                    ? <Lock className="h-3.5 w-3.5 text-slate-400" aria-label="Locked" />
                    : <span className="text-[10px] font-bold tabular-nums text-slate-600">{Math.round((known / subject.card_count) * 100)}%</span>}
                </ProgressRing>
                <span className="min-w-0">
                  <span className="block font-bold text-slate-900">{subject.name}</span>
                  <span className="text-xs tabular-nums text-slate-500">{subject.card_count} cards · {subject.flowchart_count} flowcharts</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <p className="text-xs text-slate-500">Progress, streak and due cards are saved in this browser only.</p>
    </div>
  );
};
