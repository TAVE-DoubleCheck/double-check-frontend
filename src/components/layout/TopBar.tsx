import { Logo } from '@/components/layout/Logo';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { SystemDateChip } from '@/components/layout/SystemDateChip';

/** 상단바: 로고 · 시스템 날짜 · 프로필 */
export function TopBar() {
  return (
    <header className="flex h-[88px] items-center justify-between px-7 lg:pr-10">
      <Logo />
      <div className="flex items-center gap-4">
        <SystemDateChip />
        <ProfileMenu />
      </div>
    </header>
  );
}
