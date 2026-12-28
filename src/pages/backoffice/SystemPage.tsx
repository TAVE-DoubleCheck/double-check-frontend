import { PageHeader } from '@/components/common/PageHeader';
import { BatchHistoryCard } from '@/pages/backoffice/system/BatchHistoryCard';
import { ClockCard } from '@/pages/backoffice/system/ClockCard';
import { IngestCard } from '@/pages/backoffice/system/IngestCard';
import { LedgerCard } from '@/pages/backoffice/system/LedgerCard';

/**
 * 11 시스템 관리
 * 장부 대사 결과 · 시스템 시계(앞으로만 이동) · 공공 API 적재 기록 · 하루 처리 이력
 * 날짜를 옮기면 모든 화면 데이터를 다시 불러와요 (hooks/useSystemQueries.ts)
 */
export function SystemPage() {
  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader title="시스템 관리" description="데모용 시계 · 장부 검증 · 데이터 적재." />
      <div className="grid items-start gap-[22px] xl:grid-cols-2">
        <div className="min-w-0 xl:col-span-2">
          <LedgerCard />
        </div>
        <ClockCard />
        <IngestCard />
        <div className="min-w-0 xl:col-span-2">
          <BatchHistoryCard />
        </div>
      </div>
    </div>
  );
}
