import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { ROUTES } from '@/constants/routes';

/** 로그인하지 않았으면 랜딩 화면으로 보냄 */
export function RequireAuth() {
  const { isLoggedIn } = useAuth();

  if (!isLoggedIn) return <Navigate to={ROUTES.LANDING} replace />;
  return <Outlet />;
}
