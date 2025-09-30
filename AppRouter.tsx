
import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Lazy load all page components for faster initial load
const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const LoginPage = lazy(() => import('./pages/user/LoginPage'));
const RegisterPage = lazy(() => import('./pages/user/RegisterPage'));
const PostRegisterSurveyPage = lazy(() => import('./pages/user/PostRegisterSurveyPage'));
const Layout = lazy(() => import('./pages/user/Layout'));
const MainPage = lazy(() => import('./pages/user/MainPage'));
const HistoryPage = lazy(() => import('./pages/user/HistoryPage'));
const CollectPointsPage = lazy(() => import('./pages/user/CollectPointsPage'));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const ScannerPage = lazy(() => import('./pages/admin/ScannerPage'));
const AdminHistoryPage = lazy(() => import('./pages/admin/AdminHistoryPage'));
const AdminRewardsPage = lazy(() => import('./pages/admin/AdminRewardsPage'));
const AdminTransactionsPage = lazy(() => import('./pages/admin/AdminTransactionsPage'));
const AdminListPage = lazy(() => import('./pages/admin/AdminListPage'));
const AdminPointsHistoryPage = lazy(() => import('./pages/admin/AdminPointsHistoryPage'));

const MerchantLoginPage = lazy(() => import('./pages/merchant/MerchantLoginPage'));
const MerchantDashboardPage = lazy(() => import('./pages/merchant/MerchantDashboardPage'));


const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center h-screen">
    <div className="w-16 h-16 border-4 border-t-4 border-gray-200 border-t-primary rounded-full animate-spin"></div>
  </div>
);

const AppRouter: React.FC = () => {
  const { user, admin, merchant, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={!user && !admin && !merchant ? <WelcomePage /> : (user ? <Navigate to="/app/main" /> : (admin ? <Navigate to="/admin/dashboard" /> : <Navigate to="/merchant/dashboard" />))} />
        <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/app/main" />} />
        <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/app/main" />} />
        <Route path="/post-register-survey" element={!user ? <PostRegisterSurveyPage /> : <Navigate to="/app/main" />} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={!admin ? <AdminLoginPage /> : <Navigate to="/admin/dashboard" />} />
        <Route path="/admin/dashboard" element={admin ? <AdminDashboardPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/scan" element={admin ? <ScannerPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/history" element={admin ? <AdminHistoryPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/rewards" element={admin ? <AdminRewardsPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/transactions" element={admin ? <AdminTransactionsPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/list" element={admin ? <AdminListPage /> : <Navigate to="/admin/login" />} />
        <Route path="/admin/points-history" element={admin ? <AdminPointsHistoryPage /> : <Navigate to="/admin/login" />} />

        {/* Merchant Routes */}
        <Route path="/merchant/login" element={!merchant ? <MerchantLoginPage /> : <Navigate to="/merchant/dashboard" />} />
        <Route path="/merchant/dashboard" element={merchant ? <MerchantDashboardPage /> : <Navigate to="/merchant/login" />} />

        {/* User Protected Routes */}
        <Route path="/app" element={user ? <Layout /> : <Navigate to="/login" />}>
          <Route path="main" element={<MainPage />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
        <Route path="/app/collect-points" element={user ? <CollectPointsPage /> : <Navigate to="/login" />} />
        
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;