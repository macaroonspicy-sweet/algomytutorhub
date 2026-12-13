import { useState } from 'react';
import '@/api/base44Client';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from 'sonner';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { Wrench, Clock, ShieldCheck } from 'lucide-react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { AppAuthProvider, useAppAuth } from '@/lib/AppAuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

// Pages
import Login from '@/pages/Login';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import ManagementDashboard from '@/pages/admin/ManagementDashboard';
import AdminPage from '@/pages/admin/AdminPage';
import StudentFeedback from '@/pages/StudentFeedback';
import WeeklyFeedback from '@/pages/WeeklyFeedback';
import QCSubmissions from '@/pages/QCSubmissions';
import Tasks from '@/pages/Tasks';
import TutorAdmin from '@/pages/TutorAdmin';
import TutorMetric from '@/pages/admin/TutorMetric';
import TutorDiscipline from '@/pages/admin/TutorDiscipline';
import MyMetric from '@/pages/MyMetric';
import TutorFaq from '@/pages/TutorFaq';
import CoursesCategory from '@/pages/categories/CoursesCategory';

import MyProfile from '@/pages/MyProfile';
import QCMonthlyPage from '@/pages/admin/QCMonthlyPage';
import QCTutor from '@/pages/admin/QCTutor';
import QCEvaluationAspectPage from '@/pages/categories/QCEvaluationAspectPage';
import MyQCEvaluations from '@/pages/MyQCEvaluations';
import ModuleCategoryPage from '@/pages/categories/ModuleCategory';
import StudentPerformanceCategoryPage from '@/pages/categories/StudentPerformanceCategory';
import PdfSettings from '@/pages/categories/PdfSettings';
import UnauthorizedPage from '@/pages/Unauthorized';

// Maintenance Mode Config (Ubah ke false untuk membuka akses publik kembali)
const IS_MAINTENANCE = true;
const ALLOWED_ADMIN_IDS = ['6ae228bf5ea6cafa77ede161'];
const ALLOWED_ADMIN_EMAILS = ['putrinadiaayu06@gmail.com'];
const MAINT_BYPASS_KEY = 'algo_maint_bypass';
const MAINT_BYPASS_SECRET = 'nadia2026';

function MaintenanceGate({ children }) {
  const { currentUser, isLoadingAppAuth } = useAppAuth();

  const [hasSecretBypass] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('access') === MAINT_BYPASS_SECRET) {
      localStorage.setItem(MAINT_BYPASS_KEY, 'true');
      return true;
    }
    return localStorage.getItem(MAINT_BYPASS_KEY) === 'true';
  });

  if (!IS_MAINTENANCE) {
    return children;
  }

  if (isLoadingAppAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-amber-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  const isNadia =
    currentUser &&
    (ALLOWED_ADMIN_IDS.includes(String(currentUser.id)) ||
      ALLOWED_ADMIN_EMAILS.includes(currentUser.email?.toLowerCase()));

  if (isNadia || hasSecretBypass) {
    return (
      <>
        <div className="bg-amber-400 text-slate-950 text-xs font-semibold text-center py-1.5 px-4 flex items-center justify-center gap-2 sticky top-0 z-50 shadow-sm">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            ADMIN PREVIEW MODE — Sistem sedang Under Maintenance untuk tutor &amp; tim lain.
          </span>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Wrench className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">
          System Under Maintenance
        </h1>
        <p className="text-slate-400 text-sm leading-relaxed mb-6">
          Algo Tutor Hub is currently undergoing scheduled database maintenance and upgrades. All inputs (Student Feedback, Weekly Feedback, QC, and Tasks) are temporarily paused.
        </p>
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 flex items-center justify-center gap-2.5 text-amber-300 text-sm font-medium">
          <Clock className="w-4 h-4 shrink-0" />
          <span>Back online: Tuesday, Dec 15, 2026</span>
        </div>
        <p className="text-xs text-slate-500 mt-6">
          Algonova Malaysia — Tutor Operations
        </p>
      </div>
    </div>
  );
}

function ProtectedAppLayout() {
  const { currentUser, isLoadingAppAuth } = useAppAuth();
  if (isLoadingAppAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }
  if (!currentUser) return <Navigate to="/login" replace />;
  return <Layout />;
}

function RbacRoute({ rbacKey, children }) {
  const { hasPermission } = useAppAuth();
  const keys = Array.isArray(rbacKey) ? rbacKey : [rbacKey];
  if (!keys.some((k) => hasPermission(k))) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') return <UserNotRegisteredError />;
    else if (authError.type === 'auth_required') { navigateToLogin(); return null; }
  }

  return (
    <AppAuthProvider>
      <MaintenanceGate>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedAppLayout />}>
            <Route path="/" element={<RbacRoute rbacKey="dashboard"><Dashboard /></RbacRoute>} />
            <Route
              path="/management-dashboard"
              element={
                <RbacRoute rbacKey={['task_management', 'qc_records', 'qc_monthly']}>
                  <ManagementDashboard />
                </RbacRoute>
              }
            />
            <Route path="/admin/users" element={<RbacRoute rbacKey="admin_crud"><AdminPage /></RbacRoute>} />
            <Route path="/admin/qc-tutor" element={<RbacRoute rbacKey="qc_records"><QCTutor /></RbacRoute>} />
            <Route path="/admin/qc-monthly" element={<RbacRoute rbacKey="qc_monthly"><QCMonthlyPage /></RbacRoute>} />
            <Route path="/categories/qc-aspects" element={<RbacRoute rbacKey="category_qc"><QCEvaluationAspectPage /></RbacRoute>} />
            <Route path="/student-feedback" element={<RbacRoute rbacKey="student_feedback"><StudentFeedback /></RbacRoute>} />
            <Route path="/weekly-feedback" element={<RbacRoute rbacKey="weekly_feedback"><WeeklyFeedback /></RbacRoute>} />
            <Route path="/qc/submissions" element={<RbacRoute rbacKey={['qc_records', 'my_qc']}><QCSubmissions /></RbacRoute>} />
            <Route path="/tasks" element={<RbacRoute rbacKey="task_management"><Tasks /></RbacRoute>} />
            <Route path="/tutor-admin" element={<RbacRoute rbacKey="task_management"><TutorAdmin /></RbacRoute>} />
            <Route
              path="/tutor-central/metric"
              element={
                <RbacRoute rbacKey={['task_management', 'qc_records', 'qc_monthly']}>
                  <TutorMetric />
                </RbacRoute>
              }
            />
            <Route
              path="/tutor-central/discipline"
              element={
                <RbacRoute rbacKey={['task_management', 'qc_records', 'qc_monthly']}>
                  <TutorDiscipline />
                </RbacRoute>
              }
            />
            <Route path="/my-metric" element={<MyMetric />} />
            <Route path="/faq" element={<TutorFaq />} />
            <Route path="/categories/courses" element={<RbacRoute rbacKey="category_courses"><CoursesCategory /></RbacRoute>} />

            <Route path="/categories/module" element={<RbacRoute rbacKey="category_module"><ModuleCategoryPage /></RbacRoute>} />
            <Route path="/categories/student-performance" element={<RbacRoute rbacKey="category_module"><StudentPerformanceCategoryPage /></RbacRoute>} />
            <Route path="/categories/pdf-settings" element={<RbacRoute rbacKey="pdf_settings"><PdfSettings /></RbacRoute>} />
            <Route path="/my-qc" element={<RbacRoute rbacKey="my_qc"><MyQCEvaluations /></RbacRoute>} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="/profile" element={<MyProfile />} />
          </Route>
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </MaintenanceGate>
    </AppAuthProvider>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <SonnerToaster position="bottom-right" richColors />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;