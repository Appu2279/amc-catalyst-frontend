import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider, ThemeArea } from '@/context/ThemeContext';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AdminRoute } from '@/components/AdminRoute';
import { captureReferralFromSearch } from '@/lib/referral';

// Public pages
import { Home } from '@/pages/Home';
import { Testimonials } from '@/pages/Testimonials';
import { Features } from '@/pages/Features';
import { Pricing } from '@/pages/Pricing';
import { Contact } from '@/pages/Contact';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { RegistrationSuccess } from '@/pages/RegistrationSuccess';
import { Checkout } from '@/pages/Checkout';
import { PaymentSubmitted } from '@/pages/PaymentSubmitted';

// User dashboard pages
import { Dashboard } from '@/pages/Dashboard';
import { QBank } from '@/pages/Qbank';
import { Flashcards } from '@/pages/Flashcards';
import { Notes } from '@/pages/Notes';
import { GuidelineUpdates } from '@/pages/GuidelineUpdates';
import { Recall } from '@/pages/Recall';
import { RecallModeSwitch } from '@/components/RecallModeSwitch';
import { MockExam } from '@/pages/MockExam';
import { MockExamSession } from '@/pages/MockExamSession';
import { MockExamResult } from '@/pages/MockExamResult';
import { Profile } from '@/pages/Profile';
import { RegistrationPathway } from '@/pages/RegistrationPathway';
import { RouteMap } from '@/pages/RouteMap';
import { ClassPresentations } from '@/pages/ClassPresentations';
import { ClinicalSimulator } from '@/pages/ClinicalSimulator';
import { LiveExam } from '@/pages/LiveExam';
import { LiveExamSession } from '@/pages/LiveExamSession';
import { LiveExamResultsIndex, LiveExamPublicResults } from '@/pages/LiveExamResults';

// Admin pages
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminSubjects } from '@/pages/admin/AdminSubjects';
import { AdminQuestions } from '@/pages/admin/AdminQuestions';
import { AdminImportBatches } from '@/pages/admin/AdminImportBatches';
import { AdminMockTests } from '@/pages/admin/AdminMockTests';
import { AdminMockTestDetail } from '@/pages/admin/AdminMockTestDetail';
import { AdminCourses } from '@/pages/admin/AdminCourses';
import { AdminNotes } from '@/pages/admin/AdminNotes';
import { AdminPaymentClaims } from '@/pages/admin/AdminPaymentClaims';
import { AdminReferrals } from '@/pages/admin/AdminReferrals';
import { AdminUsers } from '@/pages/admin/AdminUsers';
import { AdminLiveExams } from '@/pages/admin/AdminLiveExams';
import { AdminLiveExamDetail } from '@/pages/admin/AdminLiveExamDetail';
import { LegalPage } from '@/pages/LegalPage';
import { TERMS, PRIVACY } from '@/content/legal';

const PublicLayout = ({ children }) => (
  <ThemeArea>
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="grow">{children}</main>
      <Footer />
    </div>
  </ThemeArea>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  React.useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

// Stashes a ?ref= code from any URL so it survives until the visitor registers.
const ReferralCapture = () => {
  const { search } = useLocation();
  React.useEffect(() => { captureReferralFromSearch(search); }, [search]);
  return null;
};

const AuthRoute = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <ThemeArea>{children}</ThemeArea>;
  return <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} replace />;
};

// Blocks right-click context menu across the entire app
const NoContextMenu = () => {
  useEffect(() => {
    const block = (e) => e.preventDefault();
    document.addEventListener('contextmenu', block);
    return () => document.removeEventListener('contextmenu', block);
  }, []);
  return null;
};

export const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ThemeProvider>
        <NoContextMenu />
        <ScrollToTop />
        <ReferralCapture />
        <Routes>
          {/* Public */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/testimonials" element={<PublicLayout><Testimonials /></PublicLayout>} />
          {/* The About page was replaced by Testimonials; old links land there. */}
          <Route path="/about" element={<Navigate to="/testimonials" replace />} />
          <Route path="/features" element={<PublicLayout><Features /></PublicLayout>} />
          <Route path="/pricing" element={<PublicLayout><Pricing /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
          {/* Published live-exam results — public, outside the dashboard. */}
          <Route path="/results" element={<PublicLayout><LiveExamResultsIndex /></PublicLayout>} />
          <Route path="/results/:slug" element={<PublicLayout><LiveExamPublicResults /></PublicLayout>} />

          {/* Legal — linked from the footer, the register consent line, and each
              other. Public on purpose: a visitor must be able to read the terms
              before creating an account. */}
          <Route path="/terms" element={<PublicLayout><LegalPage doc={TERMS} /></PublicLayout>} />
          <Route path="/privacy" element={<PublicLayout><LegalPage doc={PRIVACY} /></PublicLayout>} />

          {/* Auth */}
          {/* Pre-registration launch: no Log In button links here any more, but the route
              stays reachable by direct URL so the team can still get into /admin, and so
              the 401 handler and ProtectedRoute have somewhere to redirect to. */}
          <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
          <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
          <Route path="/registration-success" element={<ThemeArea><RegistrationSuccess /></ThemeArea>} />

          {/* User dashboard */}
          <Route element={<ThemeArea><ProtectedRoute /></ThemeArea>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/qbank" element={<QBank />} />
            <Route path="/notes" element={<Notes />} />
            {/* Any plan unlocks it; free items open to every signed-in student. */}
            <Route path="/guideline-updates" element={<GuidelineUpdates />} />
            <Route path="/recall" element={<Recall />} />
            {/* key: a fresh instance, so no QBank state carries over from /qbank. */}
            <Route
              path="/recall/subjects"
              element={
                <QBank
                  key="recall-subjectwise"
                  sourceType="recall_subjectwise"
                  section="recall"
                  title="Recall Practice"
                  intro="The 2026 recalls arranged by subject and subspecialty, with full explanations."
                  headerExtra={<RecallModeSwitch />}
                />
              }
            />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/mock-exam" element={<MockExam />} />
            <Route path="/pathway-guide" element={<RegistrationPathway />} />
            <Route path="/pathway-guide/route-map" element={<RouteMap />} />
            <Route path="/class-presentations" element={<ClassPresentations />} />
            {/* Full screen, its own space: no dashboard nav. */}
            <Route path="/simulator" element={<ClinicalSimulator />} />
            {/* Live exam: open to every signed-in student, no plan needed. */}
            <Route path="/live-exam" element={<LiveExam />} />
            <Route path="/live-exam/session" element={<LiveExamSession />} />
            {/* Old address, kept so existing links and bookmarks still work. */}
            <Route path="/registration-pathway" element={<Navigate to="/pathway-guide" replace />} />
            <Route path="/mock-exam/:testId/attempt/:attemptId" element={<MockExamSession />} />
            <Route path="/mock-exam/:testId/result/:attemptId"  element={<MockExamResult />} />

            {/* Buying. Protected because a claim is opened against the signed-in
                account — pricing sends a signed-out visitor through login with
                ?next= so they arrive here with the plan they chose intact. */}
            <Route path="/checkout/:courseId" element={<Checkout />} />
            <Route path="/payment-submitted" element={<PaymentSubmitted />} />
          </Route>

          {/* Admin panel — requires role=admin */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/subjects" element={<AdminSubjects />} />
            <Route path="/admin/questions" element={<AdminQuestions />} />
            <Route path="/admin/import-batches" element={<AdminImportBatches />} />
            <Route path="/admin/mock-tests" element={<AdminMockTests />} />
            <Route path="/admin/mock-tests/:id" element={<AdminMockTestDetail />} />
            <Route path="/admin/courses" element={<AdminCourses />} />
            {/* Same page for both PDF collections; key resets its state on switch. */}
            <Route path="/admin/notes" element={<AdminNotes key="notes" />} />
            <Route path="/admin/guideline-updates" element={<AdminNotes key="guidelines" collection="guidelines" />} />
            <Route path="/admin/pathway-guide" element={<AdminNotes key="pathway" collection="pathway" />} />
            <Route path="/admin/class-presentations" element={<AdminNotes key="class_slides" collection="class_slides" />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/payments" element={<AdminPaymentClaims />} />
            <Route path="/admin/referrals" element={<AdminReferrals />} />
            <Route path="/admin/live-exams" element={<AdminLiveExams />} />
            <Route path="/admin/live-exams/:id" element={<AdminLiveExamDetail />} />
          </Route>
          {/* Old or mistyped URLs (some indexed by Google) rendered a blank page. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ThemeProvider>
    </AuthProvider>
  </BrowserRouter>
);
