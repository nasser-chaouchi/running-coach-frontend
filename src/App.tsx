import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import Layout from './components/Layout';
import { Loading } from './components/Status';
import Activities from './pages/Activities';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Plan from './pages/Plan';
import Settings from './pages/Settings';

export default function App() {
  const { session, loading, configured } = useAuth();
  if (!configured) {
    return (
      <main className="narrow">
        <h1>Configuration manquante</h1>
        <p>
          Renseignez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (voir{' '}
          <code>.env.example</code>), puis relancez le build.
        </p>
      </main>
    );
  }
  if (loading) return <Loading />;
  if (!session) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="activities" element={<Activities />} />
        <Route path="plan" element={<Plan />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
