import { useState, type ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { FilterPills } from '@/components/common/FilterPills';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { SectionTitle } from '@/components/common/SectionTitle';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table } from '@/components/common/Table';
import { Tabs } from '@/components/common/Tabs';
import { Tag } from '@/components/common/Tag';
import { DatePicker } from '@/components/form/DatePicker';
import { RadioGroup } from '@/components/form/RadioGroup';
import { Select } from '@/components/form/Select';
import { TextArea } from '@/components/form/TextArea';
import { PasswordField, TextField } from '@/components/form/TextField';
import { Toggle } from '@/components/form/Toggle';
import { useSystemDate } from '@/hooks/useSystemDate';
import type { ClaimStatus, ContractStatus } from '@/types/status';
import { formatWon } from '@/utils/format';

/**
 * 개발용 공통 컴포넌트 모아보기 (/dev/components, npm run dev 에서만 열림)
 * Figma 컴포넌트 시트·화면과 나란히 놓고 비교할 때 쓰세요.
 */
const CONTRACT_STATUSES: ContractStatus[] = [
  'APPLIED',
  'ACTIVE',
  'PAID_UP',
  'LAPSED',
  'PREMIUM_WAIVED',
  'TERMINATED',
  'NOT_ESTABLISHED',
];
const CLAIM_STATUSES: ClaimStatus[] = [
  'RECEIVED',
  'REVIEWING',
  'APPROVED',
  'REJECTED',
  'PAID',
  'CLOSED',
];

const PAYOUTS = [
  { id: 'P-0019', receiver: '이가족(배우자)', amount: 30_000_000, claimId: 'CL-0042', done: true },
  { id: 'P-0018', receiver: '최가족(부모)', amount: 10_000_000, claimId: 'CL-0039', done: false },
];

export function ComponentGalleryPage() {
  const systemDate = useSystemDate();
  const [filter, setFilter] = useState<'all' | 'available'>('all');
  const [tab, setTab] = useState<'waiting' | 'done'>('waiting');
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [period, setPeriod] = useState<string | null>('10');
  const [birthDate, setBirthDate] = useState<string | null>('1996-11-01');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | null>('MALE');
  const [isAutoPay, setIsAutoPay] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const handleLoadingClick = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 1500);
  };

  return (
    <div className="space-y-10">
      <PageHeader
        title="공통 컴포넌트"
        description="Figma 컴포넌트 시트와 나란히 비교하는 개발용 화면이에요."
        action={
          <FilterPills
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: '전체', count: 8 },
              { value: 'available', label: '가입 가능', count: 4 },
            ]}
          />
        }
      />

      <Section title="버튼">
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg">버튼</Button>
          <Button size="lg" variant="outline">
            버튼
          </Button>
          <Button size="lg" variant="outlineDark">
            버튼
          </Button>
          <Button size="lg" variant="secondary">
            버튼
          </Button>
          <Button>버튼</Button>
          <Button variant="secondary">버튼</Button>
          <Button size="sm">지급 실행</Button>
          <Button variant="ghost" size="sm">
            닫기
          </Button>
          <Button isLoading={isLoading} onClick={handleLoadingClick}>
            눌러서 로딩 보기
          </Button>
          <Button disabled>비활성</Button>
        </div>
      </Section>

      <Section title="상태 칩 · 태그">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Chip tone="neutral">상태</Chip>
            <Chip tone="info">상태</Chip>
            <Chip tone="outline">상태</Chip>
            <Chip tone="dark">상태</Chip>
            <Chip tone="muted">상태</Chip>
          </div>
          <div className="flex flex-wrap gap-2">
            {CONTRACT_STATUSES.map((status) => (
              <StatusBadge key={status} type="contract" status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {CLAIM_STATUSES.map((status) => (
              <StatusBadge key={status} type="claim" status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Tag>1종</Tag>
            <Tag>일반</Tag>
            <Tag>표준형</Tag>
            <Tag>종신</Tag>
          </div>
        </div>
      </Section>

      <Section title="카드 · 탭 · 표 · 안내">
        <div className="grid grid-cols-2 gap-5">
          <Card>
            <div className="flex items-start justify-between">
              <p className="text-ink text-lg font-bold">(무)하나로50%1종종신</p>
              <Chip>가입 가능</Chip>
            </div>
            <p className="text-ink-sub mt-2 text-sm">4008300</p>
          </Card>
          <Card isSelected>
            <div className="flex items-start justify-between">
              <p className="text-ink text-lg font-bold">(무)하나로표준1종종신</p>
              <Chip>가입 가능</Chip>
            </div>
            <p className="text-ink-sub mt-2 text-sm">선택된 카드</p>
          </Card>
        </div>

        <Tabs
          className="mt-8"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'waiting', label: '지급 대기 1건' },
            { value: 'done', label: '지급 완료 2건' },
          ]}
        />
        <Card>
          <InfoBox className="mb-4">
            P-0019는 최직원이 14:02에 지급했습니다. 이 건은 지급 완료 목록으로 이동합니다.
          </InfoBox>
          <Table
            rows={PAYOUTS}
            rowKey={(row) => row.id}
            highlightRow={(row) => row.done}
            columns={[
              { key: 'id', header: '지급번호', render: (row) => row.id },
              {
                key: 'receiver',
                header: '받는 사람',
                render: (row) => <b>{row.receiver}</b>,
              },
              {
                key: 'amount',
                header: '지급액',
                render: (row) => <b>{formatWon(row.amount)}</b>,
              },
              { key: 'claim', header: '청구번호', render: (row) => row.claimId },
              {
                key: 'action',
                header: '처리 상태',
                align: 'right',
                render: (row) =>
                  row.done ? <b>지급 완료</b> : <Button size="sm">지급 실행</Button>,
              },
            ]}
          />
          <InfoBox tone="plain" className="mt-4">
            지급이 완료되면 해당 청구의 계약 상태가 함께 변경됩니다.
          </InfoBox>
        </Card>
        <InfoBox
          tone="info"
          className="mt-5"
          title="사망보험금은 수익자(가족)가 보험사에 신청합니다"
        >
          이 화면에서는 장해로 인한 보험료 납입면제만 신청할 수 있습니다.
        </InfoBox>
        <InfoBox tone="neutral" className="mt-3">
          장해지급률은 직접 입력하지 않습니다. 담당자가 진단서를 보고 판정합니다.
        </InfoBox>
      </Section>

      <Section title="입력">
        <Card>
          <CardTitle>가입하기 폼 예시</CardTitle>
          <SectionTitle step={1}>피보험자</SectionTitle>
          <div className="grid grid-cols-2 gap-4">
            <TextField label="생년월일" value="1996-11-01 · 회원정보에서 가져옴" readOnly />
            <TextField label="성별" value="남" readOnly />
          </div>
          <div className="mt-8">
            <SectionTitle step={2}>보장 조건</SectionTitle>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="납입기간"
              value={period}
              onChange={setPeriod}
              options={[
                { value: '10', label: '10년납' },
                { value: '20', label: '20년납' },
                { value: 'all', label: '전기납' },
              ]}
            />
            <DatePicker
              label="생년월일 (달력)"
              value={birthDate}
              onChange={setBirthDate}
              maxDate={systemDate}
              helperText={`시스템 날짜(${systemDate}) 이후는 고를 수 없어요.`}
            />
            <TextField label="이메일" placeholder="이메일을 입력하세요" />
            <PasswordField label="비밀번호" placeholder="비밀번호를 입력하세요" />
            <TextField
              label="오류 예시"
              defaultValue="kim@example.com"
              errorMessage="이메일 또는 비밀번호가 올바르지 않습니다."
            />
            <RadioGroup
              name="gender"
              label="성별"
              value={gender}
              onChange={setGender}
              options={[
                { value: 'MALE', label: '남' },
                { value: 'FEMALE', label: '여' },
              ]}
            />
          </div>
          <TextArea
            className="mt-4"
            label="사고·질병 경위(참고용)"
            placeholder="사고 날짜와 내용을 적어 주세요"
          />
          <div className="mt-6 flex items-center gap-10">
            <Toggle label="자동이체(매월 3일)" checked={isAutoPay} onChange={setIsAutoPay} />
            <div className="w-80">
              <SegmentedControl
                value={authTab}
                onChange={setAuthTab}
                options={[
                  { value: 'login', label: '로그인' },
                  { value: 'signup', label: '회원가입' },
                ]}
              />
            </div>
          </div>
        </Card>
      </Section>

      <Section title="예외 상태">
        <div className="grid grid-cols-3 gap-5">
          <Card padding="md">
            <LoadingState />
          </Card>
          <Card padding="md">
            <EmptyState message="아직 청구 내역이 없어요" />
          </Card>
          <Card padding="md">
            <ErrorState onRetry={() => undefined} />
          </Card>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-ink-muted mb-4 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}
