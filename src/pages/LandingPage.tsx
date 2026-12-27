import { Link } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';

/** 팀 랜딩 디자인 확정 전 임시 진입 화면 */
export function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-white px-4">
      <Logo to={ROUTES.LANDING} />
      <Link
        to={ROUTES.LOGIN}
        className="bg-primary hover:bg-primary-dark inline-flex h-12 w-full max-w-64 items-center justify-center rounded-xl px-6 font-semibold text-white transition-colors"
      >
        로그인
      </Link>
    </main>
  );
}
