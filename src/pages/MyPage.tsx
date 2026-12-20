import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Toggle } from '@/components/form/Toggle';
import { ChevronRightIcon } from '@/components/icons';
import { myInsurancePath, ROUTES } from '@/constants/routes';
import { useMe, useMyClaims, useMyContracts } from '@/hooks/useInsuranceQueries';
import { ChangeEmailDialog, ChangePasswordDialog, WithdrawDialog } from '@/pages/my/AccountDialogs';
import { useFavorites } from '@/pages/customer/products/productFavorites';
import type { MyProfile } from '@/types/member';

/**
 * 19 마이페이지 (프로필 메뉴의 [내 정보]로 들어옴. 사이드바엔 선택된 메뉴 없음)
 * - ?tab=password 로 들어오면 (프로필 메뉴의 [비밀번호 변경]) 비밀번호 변경 팝업을 바로 띄움
 * - 왼쪽: 프로필 / 로그인·보안 / 알림 설정 / 회원 탈퇴
 * - 오른쪽(고객만): 내 보험 한눈에 / 저장한 추천 결과 / 도움말
 */
type OpenDialog = 'email' | 'password' | 'withdraw' | null;

export function MyPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const meQuery = useMe();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isCustomer = user?.role === 'CUSTOMER';
  const openedFromMenu = searchParams.get('tab') === 'password';
  const shownDialog: OpenDialog = dialog ?? (openedFromMenu ? 'password' : null);

  const closeDialog = () => {
    setDialog(null);
    if (openedFromMenu) setSearchParams({}, { replace: true });
  };
  const handleDone = (message: string) => {
    closeDialog();
    setNotice(message);
  };

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader title="내 정보" description="계정 정보와 알림 설정을 관리해요" />

      {notice && (
        <div role="status" className="mb-5">
          <InfoBox tone="success">{notice}</InfoBox>
        </div>
      )}

      {meQuery.isPending ? (
        <Card padding="none">
          <LoadingState message="내 정보를 불러오는 중이에요" />
        </Card>
      ) : meQuery.isError ? (
        <Card padding="none">
          <ErrorState message="내 정보를 불러오지 못했어요." onRetry={() => meQuery.refetch()} />
        </Card>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,432px)]">
          <div className="min-w-0 space-y-5">
            <ProfileCard profile={meQuery.data} onEdit={() => setDialog('email')} />
            <SecurityCard profile={meQuery.data} onChangePassword={() => setDialog('password')} />
            {isCustomer && <NotificationCard storageKey={`dc_notify_${meQuery.data.email}`} />}
            <button
              type="button"
              onClick={() => setDialog('withdraw')}
              className="text-ink-sub hover:text-ink px-1 text-[13px] underline-offset-2 hover:underline"
            >
              회원 탈퇴
            </button>
          </div>
          {isCustomer && (
            <div className="min-w-0 space-y-5">
              <InsuranceOverviewCard />
              <SavedRecommendationsCard />
              <HelpCard />
            </div>
          )}
        </div>
      )}

      {shownDialog === 'email' && meQuery.data && (
        <ChangeEmailDialog
          currentEmail={meQuery.data.email}
          onClose={closeDialog}
          onDone={handleDone}
        />
      )}
      {shownDialog === 'password' && (
        <ChangePasswordDialog onClose={closeDialog} onDone={handleDone} />
      )}
      {shownDialog === 'withdraw' && <WithdrawDialog onClose={closeDialog} />}
    </div>
  );
}

/* ───────── 왼쪽 ───────── */

function ProfileCard({ profile, onEdit }: { profile: MyProfile; onEdit: () => void }) {
  const fields: [string, string][] = [
    ['이름', profile.name],
    ['생년월일', profile.birthDate ?? '—'],
    ['휴대폰', profile.phone ?? '—'],
    ['이메일', profile.email],
  ];
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>프로필</CardTitle>
      <div className="border-line flex items-center gap-4 border-b pb-5">
        <span className="bg-primary-light text-primary flex size-14 shrink-0 items-center justify-center rounded-full text-xl font-bold">
          {profile.name.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-ink text-xl font-bold">{profile.name} 님</p>
          <Chip tone="muted" className="mt-1.5">
            {profile.role === 'STAFF' ? '직원 계정' : '고객 계정'}
          </Chip>
        </div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          정보 수정
        </Button>
      </div>
      <dl className="grid gap-x-6 gap-y-4 pt-5 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-ink-sub text-xs">{label}</dt>
            <dd className="text-ink mt-1 text-sm font-semibold break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function SecurityCard({
  profile,
  onChangePassword,
}: {
  profile: MyProfile;
  onChangePassword: () => void;
}) {
  const rows: { label: string; value: string; action?: ReactNode }[] = [
    { label: '아이디', value: profile.email },
    {
      label: '비밀번호',
      value: profile.passwordChangedDate ? `마지막 변경 ${profile.passwordChangedDate}` : '—',
      action: (
        <Button variant="outline" size="sm" onClick={onChangePassword}>
          변경
        </Button>
      ),
    },
    { label: '최근 로그인', value: profile.lastLoginAt ? `${profile.lastLoginAt} · 웹` : '—' },
  ];
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>로그인 · 보안</CardTitle>
      <dl>
        {rows.map(({ label, value, action }) => (
          <div
            key={label}
            className="border-line grid min-h-14 grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-3 border-b py-2 text-sm last:border-b-0"
          >
            <dt className="text-ink-sub text-[13px]">{label}</dt>
            <dd className="text-ink break-all">{value}</dd>
            <div>{action}</div>
          </div>
        ))}
      </dl>
    </Card>
  );
}

const NOTIFICATIONS = [
  { key: 'premium', label: '보험료 납부 안내', description: '납부일 3일 전에 알려 드려요' },
  {
    key: 'claim',
    label: '보험금 청구 진행 알림',
    description: '접수 · 심사 · 지급 단계가 바뀔 때',
  },
  { key: 'marketing', label: '혜택 · 이벤트 소식', description: '새 상품과 이벤트 소식' },
] as const;
type NotificationKey = (typeof NOTIFICATIONS)[number]['key'];
const DEFAULT_NOTIFICATIONS: Record<NotificationKey, boolean> = {
  premium: true,
  claim: true,
  marketing: false,
};

/** 알림 설정. TODO(백엔드 확인): 알림 설정 API가 생기면 교체 (지금은 브라우저에만 저장) */
function NotificationCard({ storageKey }: { storageKey: string }) {
  const [settings, setSettings] = useState<Record<NotificationKey, boolean>>(() => {
    try {
      return { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(localStorage.getItem(storageKey) ?? '{}') };
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  const change = (key: NotificationKey, enabled: boolean) => {
    const next = { ...settings, [key]: enabled };
    setSettings(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>알림 설정</CardTitle>
      <ul>
        {NOTIFICATIONS.map(({ key, label, description }) => (
          <li
            key={key}
            className="border-line flex min-h-14 flex-wrap items-center gap-x-6 gap-y-1 border-b py-2 last:border-b-0"
          >
            <span className="text-ink w-40 text-sm font-bold">{label}</span>
            <span className="text-ink-sub flex-1 text-xs">{description}</span>
            <Toggle
              label={label}
              checked={settings[key]}
              onChange={(enabled) => change(key, enabled)}
              showStateText={false}
              hideLabel
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ───────── 오른쪽 (고객) ───────── */

function LinkRow({ to, label, value }: { to: string; label: string; value: ReactNode }) {
  return (
    <Link
      to={to}
      className="border-line hover:bg-surface -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-lg border-b px-2 text-sm last:border-b-0"
    >
      <span className="text-ink">{label}</span>
      <span className="text-primary flex items-center gap-2 font-bold">
        {value}
        <ChevronRightIcon size={16} className="text-ink-sub" />
      </span>
    </Link>
  );
}

function InsuranceOverviewCard() {
  const { favoriteIds } = useFavorites();
  const contractsQuery = useMyContracts();
  const claimsQuery = useMyClaims();
  const ongoingClaims = claimsQuery.data?.filter(({ status }) =>
    ['RECEIVED', 'REVIEWING', 'APPROVED'].includes(status),
  );

  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>내 보험 한눈에</CardTitle>
      <nav aria-label="내 보험 바로가기">
        <LinkRow
          to={myInsurancePath('favorites')}
          label="찜한 상품"
          value={`${favoriteIds.size}개`}
        />
        <LinkRow
          to={myInsurancePath('contracts')}
          label="가입한 계약"
          value={`${contractsQuery.data?.length ?? '-'}건`}
        />
        <LinkRow
          to={ROUTES.CLAIM_NEW}
          label="진행 중인 청구"
          value={`${ongoingClaims?.length ?? '-'}건`}
        />
      </nav>
    </Card>
  );
}

/** 17-1 [결과 저장]이 쌓이는 곳. TODO(17 맞춤 추천): 저장 기능이 생기면 목록 연결 */
function SavedRecommendationsCard() {
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>저장한 추천 결과</CardTitle>
      <div className="bg-surface text-ink-sub rounded-xl px-4 py-5 text-center text-[13px]">
        아직 저장한 추천 결과가 없어요
      </div>
      <p className="text-ink-sub mt-3 text-xs">건강 정보가 포함된 결과는 저장되지 않아요</p>
    </Card>
  );
}

function HelpCard() {
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>도움말</CardTitle>
      {/* TODO: 고객센터 페이지/링크 정해지면 연결 (사이드바 고객센터와 같이) */}
      <a
        href="#"
        className="hover:bg-surface -mx-2 flex min-h-12 items-center justify-between rounded-lg px-2 text-sm"
      >
        <span className="text-ink">고객센터</span>
        <ChevronRightIcon size={16} className="text-ink-sub" />
      </a>
    </Card>
  );
}
