/**
 * A student's flashcard progress: how well each card is known and when it is
 * next due, plus how many cards they reviewed each day (for the streak and
 * daily goal).
 *
 * Kept in this browser for now. Progress that follows the student across
 * devices needs a server-side table — until then a phone and a laptop each
 * keep their own streak.
 *
 * Stored per card id, so it survives cards being added to the deck.
 */

const STORAGE_KEY = 'amc_catalyst_flashcards_v3';
// The previous deck's progress. Its cards are gone, but the days studied still
// count, so a student does not lose their streak to the new deck.
const PREVIOUS_DECK_STORAGE_KEY = 'amc_catalyst_flashcards_v2';

export const DAILY_GOAL = 20;
const SECONDS_PER_CARD = 30;

export const GRADES = Object.freeze({ KNOW: 'know', REVISE: 'revise', DIFFICULT: 'difficult' });

// Days until a card is due again. "Know" moves it one step along, "Need
// revision" one step back and due tomorrow, "Difficult" back to the start.
const INTERVALS_DAYS = [0, 1, 3, 7, 14, 30, 60];

const toDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** Today in the student's own timezone, as 'YYYY-MM-DD'. */
export const getToday = () => toDateKey(new Date());

export const addDays = (dateKey, days) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
};

const createEmptyProgress = () => ({ cards: {}, activity: {}, goalCelebratedOn: null });

export const loadProgress = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...createEmptyProgress(), ...JSON.parse(saved) };
    const previous = JSON.parse(localStorage.getItem(PREVIOUS_DECK_STORAGE_KEY) ?? 'null');
    if (previous?.activity) return { ...createEmptyProgress(), activity: previous.activity };
  } catch {
    // Unreadable or blocked storage: start fresh rather than break the page.
  }
  return createEmptyProgress();
};

export const saveProgress = (progress) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Private windows can refuse storage; progress still works for this visit.
  }
};

const scheduleCard = (card, grade) => {
  const today = getToday();
  const step = card?.step ?? 0;
  if (grade === GRADES.KNOW) {
    const nextStep = Math.min(step + 1, INTERVALS_DAYS.length - 1);
    return { step: nextStep, dueOn: addDays(today, INTERVALS_DAYS[nextStep]) };
  }
  if (grade === GRADES.REVISE) return { step: Math.max(1, step - 1), dueOn: addDays(today, 1) };
  return { step: 0, dueOn: today };
};

/** The progress after one answer: the card rescheduled and today's count bumped. */
export const recordAnswer = (progress, cardId, grade) => {
  const today = getToday();
  const previous = progress.cards[cardId];
  return {
    ...progress,
    cards: {
      ...progress.cards,
      [cardId]: {
        ...previous,
        ...scheduleCard(previous, grade),
        grade,
        missedCount: (previous?.missedCount ?? 0) + (grade === GRADES.KNOW ? 0 : 1),
      },
    },
    activity: { ...progress.activity, [today]: (progress.activity[today] ?? 0) + 1 },
  };
};

export const toggleBookmark = (progress, cardId) => {
  const card = progress.cards[cardId];
  return { ...progress, cards: { ...progress.cards, [cardId]: { ...card, isBookmarked: !card?.isBookmarked } } };
};

export const getTodayCount = (progress) => progress.activity[getToday()] ?? 0;

/**
 * Days in a row with at least one card reviewed. Today counts once something
 * is done; until then the streak is still alive from yesterday, so it does
 * not read as broken first thing in the morning.
 */
export const getStreak = (progress) => {
  let day = getToday();
  if (!progress.activity[day]) day = addDays(day, -1);
  let streak = 0;
  while (progress.activity[day]) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
};

/** Ids of cards due today or overdue, most overdue first. */
export const getDueCardIds = (progress) => {
  const today = getToday();
  return Object.entries(progress.cards)
    .filter(([, card]) => card.dueOn && card.dueOn <= today)
    .sort(([, a], [, b]) => a.dueOn.localeCompare(b.dueOn))
    .map(([cardId]) => cardId);
};

export const isCardSeen = (progress, cardId) => Boolean(progress.cards[cardId]?.grade);
export const isCardKnown = (progress, cardId) => progress.cards[cardId]?.grade === GRADES.KNOW;
export const isCardMissed = (progress, cardId) => progress.cards[cardId]?.missedCount > 0;

export const getMinutesFor = (cardCount) => Math.max(1, Math.ceil((cardCount * SECONDS_PER_CARD) / 60));
