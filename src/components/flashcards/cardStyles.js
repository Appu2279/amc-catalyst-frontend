export const LEVEL_LABELS = { 1: 'Level 1 · Essential', 2: 'Level 2 · Clinical application', 3: 'Level 3 · Advanced' };

// Full class strings so Tailwind keeps them.
const CATEGORY_STYLES = {
  'AMC Trap': 'bg-rose-50 text-rose-700',
  'Emergency Alert': 'bg-rose-50 text-rose-700',
  'Exception Alert': 'bg-amber-50 text-amber-700',
  'Drug Alert': 'bg-amber-50 text-amber-700',
  'Guideline Update': 'bg-sky-50 text-sky-700',
  'Numbers to Remember': 'bg-sky-50 text-sky-700',
  'Image Challenge': 'bg-violet-50 text-violet-700',
  Management: 'bg-emerald-50 text-emerald-700',
  'Screening & Prevention': 'bg-emerald-50 text-emerald-700',
};

export const getCategoryStyle = (category) => CATEGORY_STYLES[category] ?? 'bg-teal-50 text-teal-700';

/** Path ProtectedImage loads through the signed-in API client. */
export const getCardImageSrc = (cardId, side) => `/api/flashcards/${cardId}/images/${side}`;
