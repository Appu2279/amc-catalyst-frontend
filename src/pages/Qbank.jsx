import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/_DashboardLayout';
import {
  getQuestions, getQuestionById, checkAnswer, getAnswerReview,
  getPracticeProgress, resetPracticeProgress, getQuestionSubjects, getQuestionTopics, getQuestionIds,
  addBookmark, removeBookmark,
} from '@/api/userService';
import { Lightbox } from '@/components/ui/Lightbox';
import { ChevronLeft } from 'lucide-react';
import { useAccess } from '@/hooks/useAccess';
import { SampleBanner } from '@/components/SampleBanner';
import { PracticeGroupList } from '@/components/qbank/PracticeGroupList';
import { PracticeHeader } from '@/components/qbank/PracticeHeader';
import { QuestionCard } from '@/components/qbank/QuestionCard';
import { QuestionMap } from '@/components/qbank/QuestionMap';
import { PracticeHero } from '@/components/qbank/PracticeHero';

// Questions are fetched in pages rather than all at once: one subject can hold
// thousands of them.
const PAGE_SIZE = 50;

// Stand in for an id when the student practises the whole bank, or every
// topic of one subject.
const ALL_SUBJECTS = 'all';
const ALL_TOPICS = 'all';

// Must match PRACTICE_SCOPES on the backend. "All subjects" keeps its own
// progress, separate from the per-subject cards.
const PRACTICE_SCOPE_BY_MODE = { subject: 'default', allSubjects: 'all_subjects' };

const sumProgress = (groups) => groups.reduce(
  (sum, group) => ({
    available_count: sum.available_count + group.available_count,
    answered_count: sum.answered_count + group.answered_count,
    correct_count: sum.correct_count + group.correct_count,
  }),
  { available_count: 0, answered_count: 0, correct_count: 0 }
);

// Also mounted for the subject-wise recall (source_type 'recall_subjectwise',
// gated by the recall section) — same subject → topic → practice flow.
export const QBank = ({
  sourceType = 'qbank',
  section = 'qbank',
  title = 'Question Bank',
  intro = 'Pick a subject and work through every question in it, with full explanations.',
  headerExtra = null,
}) => {
  const { sections, samples, loading: accessLoading } = useAccess();

  // QBank is one bank practised subject by subject — which upload a question
  // arrived in does not matter to the student.
  const [subjects, setSubjects]       = useState([]);
  const [allSubjects, setAllSubjects] = useState(null);
  const [subjectsLoaded, setSubjectsLoaded] = useState(false);
  const [subjectId, setSubjectId]     = useState(null);

  // Inside a subject the student picks a topic, or all of the subject's topics.
  const [topicId, setTopicId]         = useState(null);
  const [subjectTopics, setSubjectTopics] = useState(null);

  // Narrows practice to the student's own questions: 'incorrect' or 'bookmarked'.
  const [only, setOnly]               = useState(null);
  const [bookmarkedIds, setBookmarkedIds] = useState(() => new Set());

  // The full ordered id list for the open subject, plus the questions fetched
  // so far, keyed by id.
  const [questionIds, setQuestionIds] = useState([]);
  const [questionsById, setQuestionsById] = useState({});
  const [loading, setLoading]         = useState(true);
  const [currentIdx, setCurrentIdx]   = useState(0);
  const [selectedId, setSelectedId]   = useState(null);
  const [checking, setChecking]       = useState(false);
  const [checked, setChecked]         = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [answered, setAnswered]       = useState({});
  const [resuming, setResuming]       = useState(false);
  // True while an already-answered question's earlier answer is being fetched,
  // so its options cannot be clicked and re-answered in the meantime.
  const [loadingReview, setLoadingReview] = useState(false);
  const [isGridOpen, setIsGridOpen]   = useState(false);
  // Steps through only the questions answered wrong, which is usually what a
  // student wants to study once a long set is done. Read-only review, unlike
  // QBank's "Redo incorrect", which is a fresh attempt.
  const [isIncorrectOnly, setIsIncorrectOnly] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting]     = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);

  // Which way the next question slides in: 1 forwards, -1 back.
  const directionRef = useRef(1);

  const isAllSubjects = subjectId === ALL_SUBJECTS;
  const isPractising = subjectId !== null && topicId !== null;
  // Bookmarks are one list across the bank, so practising them is not the
  // "All subjects" run and keeps to the default scope.
  const practiceScope = isAllSubjects && only !== 'bookmarked'
    ? PRACTICE_SCOPE_BY_MODE.allSubjects
    : PRACTICE_SCOPE_BY_MODE.subject;
  const practiceFilter = {
    ...(subjectId && !isAllSubjects ? { subject_id: subjectId } : {}),
    ...(topicId && topicId !== ALL_TOPICS ? { topic_id: topicId } : {}),
    ...(only ? { only, practice_scope: practiceScope } : {}),
  };
  const subjectName = subjects.find((s) => s.id === subjectId)?.name ?? title;
  const groupName = isAllSubjects
    ? 'All subjects'
    : topicId === ALL_TOPICS
      ? `All of ${subjectName}`
      : subjectTopics?.topics.find((t) => t.id === topicId)?.name ?? subjectName;
  const practiceName = only === 'bookmarked'
    ? 'Bookmarked'
    : only === 'incorrect' ? `${groupName} · Incorrect` : groupName;

  const loadSubjects = useCallback(() => {
    return getQuestionSubjects({ source_type: sourceType })
      .then((res) => {
        setSubjects(res.data?.data?.subjects ?? []);
        setAllSubjects(res.data?.data?.all_subjects ?? null);
      })
      .catch(() => {
        setSubjects([]);
        setAllSubjects(null);
      })
      .finally(() => setSubjectsLoaded(true));
  }, [sourceType]);

  const loadBookmarks = useCallback(() => {
    return getQuestionIds({ source_type: sourceType, only: 'bookmarked' })
      .then((res) => setBookmarkedIds(new Set(res.data?.data ?? [])))
      .catch(() => { /* bookmarks are optional; the stars just stay empty */ });
  }, [sourceType]);

  useEffect(() => {
    if (subjectId === null) {
      loadSubjects();
      loadBookmarks();
    }
  }, [subjectId, loadSubjects, loadBookmarks]);

  useEffect(() => {
    if (subjectId === null || isAllSubjects || topicId !== null) return;
    setSubjectTopics(null);
    getQuestionTopics({ source_type: sourceType, subject_id: subjectId })
      .then((res) => setSubjectTopics(res.data?.data ?? { subject: null, topics: [] }))
      .catch(() => setSubjectTopics({ subject: null, topics: [] }));
  }, [sourceType, subjectId, isAllSubjects, topicId]);

  const loadQuestionIds = useCallback(async () => {
    setLoading(true);
    setQuestionsById({});
    setCurrentIdx(0);
    setSelectedId(null);
    setChecked(false);
    setCheckResult(null);
    try {
      const [idsRes, progressRes] = await Promise.all([
        getQuestionIds({ source_type: sourceType, ...practiceFilter }),
        getPracticeProgress({ source_type: sourceType, ...practiceFilter, practice_scope: practiceScope })
          .catch(() => null),
      ]);

      const ids = idsRes.data?.data ?? [];
      setQuestionIds(ids);

      const answeredMap = Object.fromEntries(
        (progressRes?.data?.data?.answers ?? []).map((a) => [a.question_id, Boolean(a.is_correct)])
      );
      // Redoing incorrect or bookmarked questions is a fresh pass: the score
      // counts this session, and every question starts unanswered.
      setAnswered(only ? {} : answeredMap);

      const firstUnanswered = only ? 0 : ids.findIndex((id) => !(id in answeredMap));
      const resumeAt = firstUnanswered === -1 ? 0 : firstUnanswered;
      setCurrentIdx(resumeAt);
      setResuming(resumeAt > 0);
    } catch { /* silent */ }
    finally { setLoading(false); }
    // practiceFilter and practiceScope are derived from subjectId, topicId and only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceType, subjectId, topicId, only]);

  useEffect(() => {
    if (isPractising) loadQuestionIds();
  }, [loadQuestionIds, isPractising]);

  const currentId = questionIds[currentIdx];
  const q = currentId ? questionsById[currentId] : undefined;
  // Redo-incorrect and bookmarked runs start with nothing answered, so they
  // stay a fresh attempt rather than opening in review.
  const isAnsweredBefore = Boolean(currentId) && currentId in answered;

  // An answered question opens with the student's earlier answer and every
  // explanation already shown, instead of blank. That is what makes a finished
  // subject something they can come back to and learn from, rather than having
  // to answer all of it again to see the answers. Start over clears this.
  useEffect(() => {
    if (loading || checked || !isAnsweredBefore) return;
    let isCancelled = false;
    setLoadingReview(true);
    getAnswerReview(currentId, { practice_scope: practiceScope })
      .then((res) => {
        if (isCancelled) return;
        const review = res.data?.data;
        setSelectedId(review.selected_option_id);
        setCheckResult(review);
        setChecked(true);
      })
      // If the review cannot be loaded the question is simply left open to
      // answer again, which records a fresh result.
      .catch(() => {})
      .finally(() => { if (!isCancelled) setLoadingReview(false); });
    return () => {
      isCancelled = true;
      setLoadingReview(false);
    };
    // practiceScope is derived from subjectId and only, which reload the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, checked, isAnsweredBefore, currentId]);

  // Fetch the page holding the current question when it is not loaded yet.
  // Pages line up with the id list: same filter, same order.
  useEffect(() => {
    if (loading || !currentId || questionsById[currentId]) return;
    let isCancelled = false;
    getQuestions({
      source_type: sourceType,
      ...practiceFilter,
      is_active: true,
      limit: PAGE_SIZE,
      page: Math.floor(currentIdx / PAGE_SIZE) + 1,
    })
      .then((res) => {
        if (isCancelled) return;
        const fetched = Object.fromEntries((res.data?.data ?? []).map((item) => [item.id, item]));
        setQuestionsById((prev) => ({ ...prev, ...fetched }));
        // A question added or removed since the id list was taken shifts the
        // pages, so fall back to fetching the current one on its own.
        if (!fetched[currentId]) {
          return getQuestionById(currentId).then((single) => {
            const item = single.data?.data ?? single.data;
            if (!isCancelled && item) setQuestionsById((prev) => ({ ...prev, [item.id]: item }));
          });
        }
      })
      .catch(() => { /* the spinner stays; moving on retries */ });
    return () => { isCancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceType, loading, currentId, currentIdx, questionsById]);

  const score = useMemo(() => {
    let correct = 0, wrong = 0;
    for (const id of questionIds) {
      if (!(id in answered)) continue;
      answered[id] ? correct++ : wrong++;
    }
    return { correct, wrong };
  }, [questionIds, answered]);

  const answeredCount = score.correct + score.wrong;
  const isSetComplete = !only && questionIds.length > 0 && answeredCount === questionIds.length;
  // Only the review response carries the student's earlier pick; a fresh
  // /check response does not.
  const isReviewing = checked && checkResult?.selected_option_id !== undefined;

  const handleSelect = async (optId) => {
    if (checked || checking || loadingReview) return;
    setSelectedId(optId);
    setChecking(true);
    try {
      const res = await checkAnswer(q.id, { selected_option_id: optId, practice_scope: practiceScope });
      const result = res.data?.data ?? res.data;
      setCheckResult(result);
      setChecked(true);
      setAnswered((prev) => ({ ...prev, [q.id]: Boolean(result.is_correct) }));
    } catch {
      setSelectedId(null);
    } finally {
      setChecking(false);
    }
  };

  const toggleBookmark = async (questionId) => {
    const isBookmarked = bookmarkedIds.has(questionId);
    const update = (shouldHave) => setBookmarkedIds((prev) => {
      const next = new Set(prev);
      shouldHave ? next.add(questionId) : next.delete(questionId);
      return next;
    });
    update(!isBookmarked);
    try {
      await (isBookmarked ? removeBookmark(questionId) : addBookmark(questionId));
    } catch {
      update(isBookmarked);
    }
  };

  const handleStartOver = async () => {
    setResetting(true);
    try {
      await resetPracticeProgress({ source_type: sourceType, ...practiceFilter, practice_scope: practiceScope });
      setAnswered({});
      setCurrentIdx(0);
      setSelectedId(null);
      setChecked(false);
      setCheckResult(null);
      setResuming(false);
      setConfirmReset(false);
      setIsIncorrectOnly(false);
    } catch { /* left on screen to retry */ }
    finally { setResetting(false); }
  };

  // With "Incorrect only" on, Prev and Next step between wrong answers only.
  const findNeighbourIdx = (dir) => {
    for (let i = currentIdx + dir; i >= 0 && i < questionIds.length; i += dir) {
      if (!isIncorrectOnly || answered[questionIds[i]] === false) return i;
    }
    return -1;
  };
  const prevIdx = findNeighbourIdx(-1);
  const nextIdx = findNeighbourIdx(1);

  const jumpTo = (idx) => {
    if (idx < 0 || idx >= questionIds.length || idx === currentIdx) return;
    directionRef.current = idx > currentIdx ? 1 : -1;
    setResuming(false);
    setCurrentIdx(idx);
    setSelectedId(null);
    setChecked(false);
    setCheckResult(null);
  };

  const go = (dir) => jumpTo(dir < 0 ? prevIdx : nextIdx);

  const toggleIncorrectOnly = () => {
    const isTurningOn = !isIncorrectOnly;
    setIsIncorrectOnly(isTurningOn);
    if (isTurningOn && answered[questionIds[currentIdx]] !== false) {
      jumpTo(questionIds.findIndex((id) => answered[id] === false));
    }
  };

  // "3 of 12" within the wrong answers, shown while the filter is on.
  const incorrectPosition = isIncorrectOnly
    ? questionIds.slice(0, currentIdx + 1).filter((id) => answered[id] === false).length
    : 0;

  const openPractice = (nextSubjectId, nextTopicId, nextOnly = null) => {
    setSubjectId(nextSubjectId);
    setTopicId(nextTopicId);
    setOnly(nextOnly);
  };

  // Back one level: to the topics of this subject, or to the subject list when
  // practising the whole bank.
  const leavePractice = () => {
    if (isAllSubjects) setSubjectId(null);
    setTopicId(null);
    setOnly(null);
    setQuestionIds([]);
    setQuestionsById({});
    setCurrentIdx(0);
    setSelectedId(null);
    setChecked(false);
    setCheckResult(null);
    setResuming(false);
    setConfirmReset(false);
    setIsIncorrectOnly(false);
    setIsGridOpen(false);
  };

  const showingSamples = !sections[section] && samples[section] > 0;
  const hasPlan = Boolean(sections[section]);

  const renderPage = (content) => (
    <DashboardLayout active={section}>
      {showingSamples && <SampleBanner count={samples[section]} noun="questions" />}
      <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{content}</div>
    </DashboardLayout>
  );

  const spinner = (
    <div className="p-16" role="status" aria-label="Loading">
      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-brand-violet border-t-transparent" />
    </div>
  );

  if (accessLoading || !subjectsLoaded) return renderPage(spinner);

  // ── Subject picker ──────────────────────────────────────────────────────────
  if (subjectId === null) {
    const mixedRows = [
      allSubjects && {
        ...allSubjects,
        id: ALL_SUBJECTS,
        name: 'All subjects, mixed',
        note: 'Keeps its own progress, separate from each subject',
        onOpen: () => openPractice(ALL_SUBJECTS, ALL_TOPICS),
        onRedoIncorrect: () => openPractice(ALL_SUBJECTS, ALL_TOPICS, 'incorrect'),
      },
      bookmarkedIds.size > 0 && {
        id: 'bookmarked',
        name: 'Bookmarked',
        note: 'Questions you saved to come back to',
        question_count: bookmarkedIds.size,
        available_count: bookmarkedIds.size,
        answered_count: 0,
        correct_count: 0,
        onOpen: () => openPractice(ALL_SUBJECTS, ALL_TOPICS, 'bookmarked'),
      },
    ].filter(Boolean);
    const subjectRows = subjects.map((s) => ({
      ...s,
      onOpen: () => setSubjectId(s.id),
      onRedoIncorrect: () => openPractice(s.id, ALL_TOPICS, 'incorrect'),
    }));

    return renderPage(
      <>
        <PracticeHero title={title} intro={intro} overall={sumProgress(subjects)}>{headerExtra}</PracticeHero>
        {subjects.length === 0 ? (
          <p className="mt-10 text-slate-500">No questions are available yet. New questions will appear here once they are added.</p>
        ) : (
          <>
            <PracticeGroupList rows={subjectRows} hasPlan={hasPlan} />
            <h2 className="mt-10 text-lg font-semibold text-slate-900">Across every subject</h2>
            <PracticeGroupList rows={mixedRows} hasPlan={hasPlan} />
          </>
        )}
      </>
    );
  }

  // ── Topic picker (inside one subject) ────────────────────────────────────────
  if (topicId === null) {
    const wholeSubject = subjectTopics?.subject;
    const topicRows = (subjectTopics?.topics ?? []).map((t) => ({
      ...t,
      onOpen: () => setTopicId(t.id),
      onRedoIncorrect: () => openPractice(subjectId, t.id, 'incorrect'),
    }));

    return renderPage(
      <>
        <button onClick={() => setSubjectId(null)} className="-ml-1 flex items-center gap-1 rounded-lg py-1 pr-2 text-sm font-medium text-slate-500 hover:text-slate-900">
          <ChevronLeft className="h-4 w-4" /> All subjects
        </button>
        {!subjectTopics ? spinner : (
          <>
            <div className="mt-3">
              <PracticeHero title={subjectName} intro="Practise the whole subject, or narrow it down to one topic." overall={wholeSubject} />
            </div>
            {wholeSubject && (
              <PracticeGroupList
                hasPlan={hasPlan}
                rows={[{
                  ...wholeSubject,
                  // Subject and topic ids overlap, so it cannot keep its own here.
                  id: ALL_TOPICS,
                  name: `All of ${subjectName}`,
                  onOpen: () => setTopicId(ALL_TOPICS),
                  onRedoIncorrect: () => openPractice(subjectId, ALL_TOPICS, 'incorrect'),
                }, ...topicRows]}
              />
            )}
          </>
        )}
      </>
    );
  }

  // ── Practice ─────────────────────────────────────────────────────────────────
  const isLoadingQuestion = loading || (questionIds.length > 0 && !q);
  const backLabel = isAllSubjects ? 'All subjects' : subjectName;

  return renderPage(
    <>
      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      <button onClick={leavePractice} className="-ml-1 flex items-center gap-1 rounded-lg py-1 pr-2 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ChevronLeft className="h-4 w-4" /> {backLabel}
      </button>

      {isLoadingQuestion && spinner}
      {!isLoadingQuestion && questionIds.length === 0 && (
        <p className="mt-10 text-slate-500">
          {only === 'incorrect' ? 'Nothing to redo. You have no incorrect answers here.' : 'No questions here yet.'}
        </p>
      )}
      {!isLoadingQuestion && q && (
        <>
          <PracticeHeader
            name={practiceName}
            total={questionIds.length}
            score={score}
            isSetComplete={isSetComplete}
            isResuming={resuming && !checked}
            canReset={!only && answeredCount > 0}
            isConfirmingReset={confirmReset}
            isResetting={resetting}
            onAskReset={() => setConfirmReset(true)}
            onCancelReset={() => setConfirmReset(false)}
            onReset={handleStartOver}
          />
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
            <QuestionMap
              ids={questionIds}
              answered={answered}
              currentIdx={currentIdx}
              isOpen={isGridOpen}
              onToggleOpen={() => setIsGridOpen((v) => !v)}
              isIncorrectOnly={isIncorrectOnly}
              incorrectPosition={incorrectPosition}
              incorrectCount={score.wrong}
              canFilterIncorrect={!only && (isIncorrectOnly || score.wrong > 0)}
              onToggleIncorrectOnly={toggleIncorrectOnly}
              onJump={(idx) => {
                jumpTo(idx);
                setIsGridOpen(false);
              }}
            />
            <QuestionCard
              // A new question mounts fresh, so it can slide in from the side the student is moving to.
              key={q.id}
              question={q}
              number={currentIdx + 1}
              direction={directionRef.current}
              selectedId={selectedId}
              isChecking={checking}
              isLoadingReview={loadingReview}
              isReviewing={isReviewing}
              result={checked ? checkResult : null}
              isBookmarked={bookmarkedIds.has(q.id)}
              onToggleBookmark={() => toggleBookmark(q.id)}
              onSelect={handleSelect}
              onOpenImage={setLightboxSrc}
              onPrevious={prevIdx === -1 ? null : () => go(-1)}
              onNext={nextIdx === -1 ? null : () => go(1)}
              onFinish={leavePractice}
              finishLabel={`Back to ${backLabel}`}
            />
          </div>
        </>
      )}
    </>
  );
};
