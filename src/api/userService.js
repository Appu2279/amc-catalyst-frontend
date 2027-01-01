import axiosInstance from "../lib/axiosInstance";

export const getUsers    = () => axiosInstance.get("/users");
export const registerUser = (data) => axiosInstance.post("/auth/register", data);
export const loginUser    = (data) => axiosInstance.post("/auth/login", data);

// ── This student's own account ────────────────────────────────────────────────
// getMyProfile returns the fields collected at registration; updateMyProfile
// takes only the ones that changed. Both are under /api/me, guarded by the token.
export const getMyProfile    = ()     => axiosInstance.get('/me');
export const updateMyProfile = (data) => axiosInstance.patch('/me', data);

// Profile picture. Content-Type is nulled so the browser sets the multipart
// boundary itself — see submitPaymentClaim below for the same trick.
export const uploadMyAvatar = (file) => {
  const body = new FormData();
  body.append('avatar', file);
  return axiosInstance.post('/me/avatar', body, {
    headers: { 'Content-Type': null },
    timeout: 60000,
  });
};
export const deleteMyAvatar = () => axiosInstance.delete('/me/avatar');

// This student's own referral code + the current offer (mode + reward amount).
export const getMyReferral = () => axiosInstance.get('/me/referral');

// ── Subjects & Topics (public) ────────────────────────────────────────────────
export const getSubjectsPublic      = ()   => axiosInstance.get('/subjects');
export const getSubjectTopicsPublic = (id) => axiosInstance.get(`/subjects/${id}/topics`);

// ── Questions (practice: QBank / Recall) ──────────────────────────────────────
// Supports params: source_type, subject_id, topic_id, difficulty, search, page, limit
export const getQuestions    = (params) => axiosInstance.get('/questions', { params });
export const getQuestionById = (id)     => axiosInstance.get(`/questions/${id}`);
// Called only after student picks an option — backend reveals is_correct + explanations
export const checkAnswer     = (id, data) => axiosInstance.post(`/questions/${id}/check`, data);

// An already-answered question's reveal (the student's pick, the correct answer
// and explanations) without answering again — for reviewing a finished set.
// 404 when the student has not answered it in this practice scope.
export const getAnswerReview = (id, params) => axiosInstance.get(`/questions/${id}/review`, { params });

// Which practice questions this student has already answered, so Recall can
// resume where they stopped — including after logging out or moving device.
// Returns answered question ids rather than a position; see the note in
// question.service.js for why.
// The batches (recall months) a student can choose between. Hidden batches are
// filtered out server-side, so what comes back is exactly what to offer.
export const getQuestionBatches = (params) => axiosInstance.get('/questions/batches', { params });

// QBank is practised by subject, then optionally by topic: each with its
// question count and this student's progress, then the ordered ids to practise.
export const getQuestionSubjects = (params) => axiosInstance.get('/questions/subjects', { params });
export const getQuestionTopics   = (params) => axiosInstance.get('/questions/topics', { params });

// Bookmarks — practised back through getQuestionIds({ only: 'bookmarked' }).
export const addBookmark    = (questionId) => axiosInstance.post('/bookmarks', { question_id: questionId });
export const removeBookmark = (questionId) => axiosInstance.delete(`/bookmarks/${questionId}`);
export const getQuestionIds      = (params) => axiosInstance.get('/questions/ids', { params });

export const getPracticeProgress = (params) => axiosInstance.get('/questions/progress', { params });

// "Start over" — clears this student's answers for one practice mode so the set
// can be worked through again. source_type is required by the API on purpose.
export const resetPracticeProgress = (params) =>
  axiosInstance.delete('/questions/progress', { params });

// Wraps a raw image URL in the authenticated proxy endpoint so the storage URL
// is never directly exposed and Cache-Control: no-store is enforced server-side.
export const proxyImageUrl = (url) =>
  url ? `/api/images/proxy?url=${encodeURIComponent(url)}` : url;

// ── Analytics ─────────────────────────────────────────────────────────────────
export const getAnalyticsSummary   = ()       => axiosInstance.get('/analytics/summary');
export const getSubjectPerformance = ()       => axiosInstance.get('/analytics/subjects');
export const getWeakTopics         = ()       => axiosInstance.get('/analytics/weak-topics');
export const getAttemptHistory     = (params) => axiosInstance.get('/analytics/history', { params });

// ── Mock Tests (user-facing) ──────────────────────────────────────────────────
export const getPublishedMockTests = ()   => axiosInstance.get('/mock-tests');
export const getMockTestInfo       = (id) => axiosInstance.get(`/mock-tests/${id}`);
export const startMockTest         = (id) => axiosInstance.post(`/mock-tests/${id}/start`);
// { [mock_test_id]: { in_progress, last_completed } } for the signed-in student.
export const getMyMockAttempts     = ()   => axiosInstance.get('/mock-tests/my-attempts');

// ── Attempts ──────────────────────────────────────────────────────────────────
export const getAttempt       = (attemptId)       => axiosInstance.get(`/attempts/${attemptId}`);
export const submitAnswer     = (attemptId, data) => axiosInstance.post(`/attempts/${attemptId}/answer`, data);
export const submitAttempt    = (attemptId)       => axiosInstance.post(`/attempts/${attemptId}/submit`);
export const getAttemptResult = (attemptId)       => axiosInstance.get(`/attempts/${attemptId}/result`);

// ── Access & payments (this student's own) ────────────────────────────────────

/**
 * What this student may open, and the subscriptions behind it.
 *
 * Convenience for rendering only — every gated endpoint checks entitlement
 * again server-side, so a client that ignores this gains nothing. Shape:
 *   { sections: { notes, qbank, recall, mocks }, admin_override, subscriptions[] }
 */
export const getMyAccess = () => axiosInstance.get('/me/access');

// Online class WhatsApp/Telegram invite links; 403 unless the plan includes online classes.
export const getMyClassGroups = () => axiosInstance.get('/me/class-groups');

// This student's payment claims, newest first. Drives the "under review" banner
// so people stop wondering whether their transfer landed.
export const getMyPaymentClaims = () => axiosInstance.get('/payment-claims/mine');

/**
 * Opens a payment claim for a plan, or returns the one already open.
 *
 * Called when the buyer reaches the QR page rather than when they say they
 * paid: the reference code has to be on screen before they transfer anything,
 * because it is what ties a line in the bank statement back to a person.
 */
export const startPaymentClaim = (courseId) =>
  axiosInstance.post('/payment-claims', { course_id: courseId });

/**
 * Records that the buyer says they have paid.
 *
 * multipart, because it may carry a screenshot. Content-Type is nulled so the
 * browser sets the multipart boundary itself — see uploadNote for why setting
 * the string by hand does not work.
 */
export const submitPaymentClaim = (id, { utr, amount_claimed, screenshot }) => {
  const body = new FormData();
  body.append('utr', utr);
  if (amount_claimed !== undefined && amount_claimed !== '') {
    body.append('amount_claimed', amount_claimed);
  }
  if (screenshot) body.append('screenshot', screenshot);

  return axiosInstance.post(`/payment-claims/${id}/submit`, body, {
    headers: { 'Content-Type': null },
    timeout: 120000,
  });
};

// Enter a referral code by hand (checkout), for buyers who did not arrive on a
// referral link. Only before their first approved payment.
export const applyReferralCode = (code) => axiosInstance.post('/me/referral/apply', { code });

// The flashcards deck. Every signed-in student gets the outline; cards come
// back only for free samples unless their plan includes Flashcards.
export const getFlashcardDeck = () => axiosInstance.get('/flashcards');
