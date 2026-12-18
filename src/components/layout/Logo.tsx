import { Link } from 'react-router-dom';

/** 더블체크 로고 (파란 이중 체크 + 워드마크) */
export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="text-ink flex items-center gap-2.5" aria-label="DoubleCheck 홈">
      <svg width="30" height="20" viewBox="0 0 30 20" fill="none" aria-hidden>
        <path
          d="M2.5 11 7.5 16 18 4.5M12.5 15.5 13 16 25.5 3"
          stroke="#2563EB"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[22px] font-bold tracking-tight">DoubleCheck</span>
    </Link>
  );
}
