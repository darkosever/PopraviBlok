import { Navigate, Outlet } from 'react-router-dom';
import { useIsManager } from '../hooks/useIsManager';

export default function ManagerRoute() {
  const { loading, isManager } = useIsManager();
  if (loading) return <p>Nalaganje…</p>;
  return isManager ? <Outlet /> : <Navigate to="/" replace />;
}
