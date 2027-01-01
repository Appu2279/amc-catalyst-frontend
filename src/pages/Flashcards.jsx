import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/_DashboardLayout';
import { CardLibrary } from '@/components/flashcards/CardLibrary';
import { CardPlayer } from '@/components/flashcards/CardPlayer';
import { Celebration } from '@/components/flashcards/Celebration';
import { FlashcardsHome } from '@/components/flashcards/FlashcardsHome';
import { FlowchartList } from '@/components/flashcards/FlowchartList';
import { LockedSection, LOCKED_COPY } from '@/components/LockedSection';
import { getFlashcardDeck } from '@/api/userService';
import {
  DAILY_GOAL, GRADES, getDueCardIds, getToday, getTodayCount, isCardMissed, isCardSeen,
  loadProgress, recordAnswer, saveProgress, toggleBookmark,
} from '@/utils/flashcardProgress';
import { shuffled } from '@/utils/shuffled';

const NEW_CARDS_PER_DAY = DAILY_GOAL;

// Values of ?session= in the URL. 'daily' can be linked to directly (the
// Dashboard does); 'cards' is a pile picked on this page.
const SESSIONS = Object.freeze({ DAILY: 'daily', CARDS: 'cards' });

const LAST_MINUTE_CATEGORIES = ['Exception Alert', 'Numbers to Remember', 'Drug Alert', 'Guideline Update', 'AMC Trap'];

const needsWork = (card, progress) => isCardMissed(progress, card.id)
  || [GRADES.REVISE, GRADES.DIFFICULT].includes(progress.cards[card.id]?.grade);

/** Each study mode is the same card list, narrowed to one kind of card. */
const LIBRARY_VIEWS = {
  library: {
    tab: 'All cards',
    title: 'Flashcard library',
    description: 'Every card, by subject, topic, category and level.',
    matches: () => true,
  },
  images: {
    tab: 'Image challenge',
    title: 'Image challenge',
    description: 'Dermatology, radiology, ophthalmology, ECG and orthopaedic images. Choose an answer to see the explanation.',
    matches: (card) => card.hasImage,
  },
  recall: {
    tab: 'Recall practice',
    title: 'Recall practice',
    description: 'Practice questions written on topics that appeared in recent recall lists. They are reconstructed questions, not word-for-word AMC questions.',
    matches: (card) => card.recall && !card.hasImage,
    hasRecallFilter: true,
  },
  'last-minute': {
    tab: 'Last-minute',
    title: 'Last-minute revision',
    description: 'Exceptions, contraindications, numbers to remember, drug alerts and updated Australian recommendations.',
    matches: (card) => LAST_MINUTE_CATEGORIES.includes(card.category) || card.exception || card.update,
  },
  mistakes: {
    tab: 'Wrong answers',
    title: 'Wrong-answer revision',
    description: 'Cards you answered incorrectly or marked Need revision or Difficult.',
    matches: needsWork,
    emptyMessage: 'Nothing here yet. Cards appear when you mark them Need revision or Difficult.',
  },
};

const FLOWCHARTS_VIEW = 'flowcharts';

const TABS = [
  ['', 'Overview'],
  ...Object.entries(LIBRARY_VIEWS).map(([view, { tab }]) => [view, tab]),
  [FLOWCHARTS_VIEW, 'Flowcharts'],
];

export const Flashcards = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [progress, setProgress] = useState(loadProgress);
  const [deck, setDeck] = useState(null);
  const [isDeckFailed, setIsDeckFailed] = useState(false);
  // Fixed when the session starts, so answering a card does not reshuffle the
  // pile underneath the student.
  const [session, setSession] = useState(null);
  const [celebration, setCelebration] = useState(null);

  const view = searchParams.get('view') ?? '';
  const subject = searchParams.get('subject') ?? '';
  const sessionKind = searchParams.get('session');

  useEffect(() => {
    getFlashcardDeck()
      .then((res) => setDeck(res.data.data))
      .catch(() => setIsDeckFailed(true));
  }, []);

  useEffect(() => saveProgress(progress), [progress]);

  // Cards the student can open now; a lapsed plan's due cards wait.
  const dailyCards = useMemo(() => {
    if (!deck) return { due: [], fresh: [] };
    const cardsById = new Map(deck.cards.map((card) => [card.id, card]));
    return {
      due: getDueCardIds(progress).map((id) => cardsById.get(id)).filter(Boolean),
      fresh: deck.cards.filter((card) => !isCardSeen(progress, card.id)),
    };
  }, [deck, progress]);
  const newCount = Math.min(dailyCards.fresh.length, NEW_CARDS_PER_DAY);

  const buildDailySession = useCallback(() => ({
    id: Date.now(),
    title: 'Daily revision',
    cards: [...dailyCards.due, ...shuffled(dailyCards.fresh).slice(0, NEW_CARDS_PER_DAY)],
  }), [dailyCards]);

  // Opening ?session=daily directly builds the pile once the deck has loaded.
  useEffect(() => {
    if (deck && sessionKind === SESSIONS.DAILY && !session) setSession(buildDailySession());
  }, [deck, sessionKind, session, buildDailySession]);

  const getViewParams = () => ({ ...(view && { view }), ...(subject && { subject }) });

  // In the URL so the browser's Back button leaves the session, not the page.
  const startSession = (title, cards) => {
    setSession({ id: Date.now(), title, cards });
    setSearchParams({ ...getViewParams(), session: SESSIONS.CARDS });
  };
  const startDaily = () => {
    setSession(buildDailySession());
    setSearchParams({ session: SESSIONS.DAILY });
  };
  const exitSession = () => setSearchParams(getViewParams(), { replace: true });

  const handleAnswer = useCallback((cardId, grade) => {
    let next = recordAnswer(progress, cardId, grade);
    const today = getToday();
    if (getTodayCount(next) >= DAILY_GOAL && progress.goalCelebratedOn !== today) {
      next = { ...next, goalCelebratedOn: today };
      setCelebration({ id: Date.now(), message: `Daily goal reached: ${DAILY_GOAL} cards today!` });
    }
    setProgress(next);
  }, [progress]);

  if (!deck) {
    return (
      <DashboardLayout active="flashcards">
        <div className="p-16 text-center text-sm text-slate-500">
          {isDeckFailed
            ? 'Flashcards could not be loaded. Please refresh the page to try again.'
            : <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-brand-blue border-t-transparent" role="status" aria-label="Loading flashcards" />}
        </div>
      </DashboardLayout>
    );
  }

  const isInSession = Boolean(sessionKind && session);

  const renderView = () => {
    if (view === FLOWCHARTS_VIEW) return <FlowchartList flowcharts={deck.flowcharts} />;

    const libraryView = LIBRARY_VIEWS[view];
    if (!libraryView) {
      return (
        <FlashcardsHome
          deck={deck}
          progress={progress}
          dueCount={dailyCards.due.length}
          newCount={newCount}
          onStartDaily={startDaily}
          onStart={startSession}
          onOpenSubject={(name) => setSearchParams({ view: 'library', subject: name })}
        />
      );
    }

    const isSubjectLocked = !deck.has_access && subject && !deck.cards.some((card) => card.subject === subject);
    if (isSubjectLocked) return <LockedSection {...LOCKED_COPY.flashcards} sampleCount={deck.cards.length} />;

    return (
      <CardLibrary
        key={`${view}-${subject}`}
        title={libraryView.title}
        description={libraryView.description}
        emptyMessage={libraryView.emptyMessage ?? 'No sample cards of this kind. The full deck comes with a plan.'}
        cards={deck.cards.filter((card) => libraryView.matches(card, progress))}
        progress={progress}
        initialSubject={subject}
        hasRecallFilter={libraryView.hasRecallFilter}
        onStart={startSession}
      />
    );
  };

  return (
    <DashboardLayout active="flashcards">
      {celebration && <Celebration key={celebration.id} message={celebration.message} onDone={() => setCelebration(null)} />}
      <nav aria-label="Flashcard modes" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:px-6">
        {TABS.map(([key, label]) => (
          <button
            key={label}
            onClick={() => setSearchParams(key ? { view: key } : {})}
            aria-current={view === key ? 'page' : undefined}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${view === key ? 'bg-slate-900 text-white dark:bg-brand-violet' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="mx-auto max-w-6xl p-4 md:p-6">
        {/* Card animations switch off for students who ask their device for less motion. */}
        <MotionConfig reducedMotion="user">
          {isInSession && (
            <CardPlayer
              key={session.id}
              title={session.title}
              cards={session.cards}
              progress={progress}
              onAnswer={handleAnswer}
              onToggleBookmark={(cardId) => setProgress((prev) => toggleBookmark(prev, cardId))}
              onExit={exitSession}
            />
          )}
          {/* Hidden rather than unmounted, so filters are still set after a session. */}
          <div hidden={isInSession}>{renderView()}</div>
        </MotionConfig>
      </main>
    </DashboardLayout>
  );
};
