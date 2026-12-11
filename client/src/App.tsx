import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { UIProvider } from './context/UIContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Opportunities from './pages/Opportunities';
import LearningPage from './pages/Learning';
import Plans from './pages/Plans';
import CalendarPage from './pages/Calendar';
import Analytics from './pages/Analytics';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-full items-center justify-center text-sm text-muted">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <DataProvider>
      <UIProvider>
        <Layout />
      </UIProvider>
    </DataProvider>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={!loading && user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="learning" element={<LearningPage />} />
        <Route path="plans" element={<Plans />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
