import React, { useMemo, useState } from 'react';
import { Search, Shuffle } from 'lucide-react';
import { GRADES, isCardMissed, isCardSeen } from '@/utils/flashcardProgress';
import { shuffled } from '@/utils/shuffled';
import { getCategoryStyle } from './cardStyles';

const VISIBLE_LIMIT = 60;
const LEVELS = [1, 2, 3];

const STATUS_FILTERS = {
  unattempted: { label: 'Unattempted', matches: (progress, id) => !isCardSeen(progress, id) },
  know: { label: 'Know', matches: (progress, id) => progress.cards[id]?.grade === GRADES.KNOW },
  revise: { label: 'Need revision', matches: (progress, id) => progress.cards[id]?.grade === GRADES.REVISE },
  difficult: { label: 'Difficult', matches: (progress, id) => progress.cards[id]?.grade === GRADES.DIFFICULT },
  missed: { label: 'Missed before', matches: isCardMissed },
  bookmarked: { label: 'Bookmarked', matches: (progress, id) => Boolean(progress.cards[id]?.isBookmarked) },
};

const getDistinct = (values) => [...new Set(values)];

const matchesSearch = (card, query) => [card.question, card.answer, card.topic, card.subject, card.explanation, ...(card.tags ?? [])]
  .some((text) => text?.toLowerCase().includes(query));

const FilterSelect = ({ label, value, options, onChange }) => (
  <select
    aria-label={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
  >
    <option value="">{label}</option>
    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select>
);

/** A filterable list of cards that can be studied in order or shuffled. */
export const CardLibrary = ({ title, description, cards, progress, initialSubject = '', hasRecallFilter = false, emptyMessage, onStart }) => {
  const [filters, setFilters] = useState({
    subject: initialSubject, topic: '', category: '', level: '', status: '', recall: '', search: '',
  });
  const setFilter = (key) => (value) => setFilters((prev) => ({
    ...prev, [key]: value, ...(key === 'subject' && { topic: '' }),
  }));

  const visibleCards = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return cards.filter((card) => (!filters.subject || card.subject === filters.subject)
      && (!filters.topic || card.topic === filters.topic)
      && (!filters.category || card.category === filters.category)
      && (!filters.level || card.difficulty === Number(filters.level))
      && (!filters.recall || card.recall?.includes(filters.recall))
      && (!filters.status || STATUS_FILTERS[filters.status].matches(progress, card.id))
      && (!query || matchesSearch(card, query)));
  }, [cards, filters, progress]);

  const asOptions = (values) => values.map((value) => [value, value]);
  const subjects = getDistinct(cards.map((c) => c.subject));
  const topics = getDistinct(cards.filter((c) => !filters.subject || c.subject === filters.subject).map((c) => c.topic)).sort();
  const categories = getDistinct(cards.map((c) => c.category));
  const recallLists = hasRecallFilter ? getDistinct(cards.flatMap((c) => c.recall ?? [])) : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-500">{description}</p>

      {cards.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{emptyMessage}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <label className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:ring-2 focus-within:ring-brand-blue sm:w-64">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="search"
                aria-label="Search cards"
                placeholder="Search cards"
                value={filters.search}
                onChange={(event) => setFilter('search')(event.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
            {recallLists.length > 0 && <FilterSelect label="All recall lists" value={filters.recall} options={asOptions(recallLists)} onChange={setFilter('recall')} />}
            <FilterSelect label="All subjects" value={filters.subject} options={asOptions(subjects)} onChange={setFilter('subject')} />
            <FilterSelect label="All topics" value={filters.topic} options={asOptions(topics)} onChange={setFilter('topic')} />
            {categories.length > 1 && <FilterSelect label="All categories" value={filters.category} options={asOptions(categories)} onChange={setFilter('category')} />}
            <FilterSelect label="All levels" value={filters.level} options={LEVELS.map((level) => [level, `Level ${level}`])} onChange={setFilter('level')} />
            <FilterSelect label="Any status" value={filters.status} options={Object.entries(STATUS_FILTERS).map(([key, { label }]) => [key, label])} onChange={setFilter('status')} />
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <p className="text-sm text-slate-600" role="status"><strong className="text-slate-900">{visibleCards.length}</strong> {visibleCards.length === 1 ? 'card' : 'cards'}</p>
              <div className="flex gap-2">
                <button disabled={!visibleCards.length} onClick={() => onStart(title, shuffled(visibleCards))} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 disabled:opacity-40">
                  <Shuffle className="h-4 w-4" /> Shuffle
                </button>
                <button disabled={!visibleCards.length} onClick={() => onStart(title, visibleCards)} className="rounded-lg bg-brand-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-40">
                  Study in order
                </button>
              </div>
            </div>
            {visibleCards.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No cards match. Try clearing a filter.</p>}
            <ul className="divide-y divide-slate-100">
              {visibleCards.slice(0, VISIBLE_LIMIT).map((card) => (
                <li key={card.id}>
                  <button onClick={() => onStart(title, [card])} className="w-full px-4 py-3 text-left hover:bg-slate-50">
                    <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${getCategoryStyle(card.category)}`}>{card.category}</span>
                      {card.subject} · {card.topic}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-slate-800">{card.question}</span>
                  </button>
                </li>
              ))}
            </ul>
            {visibleCards.length > VISIBLE_LIMIT && (
              <p className="border-t border-slate-100 p-4 text-xs text-slate-500">Showing {VISIBLE_LIMIT} of {visibleCards.length}. Start a session to study all of them.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
