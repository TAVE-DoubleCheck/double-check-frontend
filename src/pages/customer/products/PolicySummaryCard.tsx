import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { cn } from '@/utils/cn';
import type { PolicySummarySection } from './productPolicySummary';

/** 15번 화면의 요약 항목 카드. 좁은 화면에서는 값이 다음 줄로 자연스럽게 내려간다. */
export function PolicySummaryCard({ section }: { section: PolicySummarySection }) {
  return (
    <Card padding="none" className="@container/summary-card min-h-[234px] px-5 py-6 sm:px-7">
      <h2 className="text-ink mb-4 text-lg/7 font-bold">{section.title}</h2>
      <dl className="divide-line divide-y">
        {section.rows.map((row) => (
          <div
            key={row.label}
            className="grid min-h-[52px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 @[26rem]/summary-card:grid-cols-[minmax(90px,132px)_minmax(0,1fr)_auto]"
          >
            <dt className="text-ink-sub text-sm/5.5 font-medium break-keep">{row.label}</dt>
            <dd
              className={cn(
                'col-span-2 col-start-1 row-start-2 text-base/6.5 break-keep @[26rem]/summary-card:col-span-1 @[26rem]/summary-card:col-start-2 @[26rem]/summary-card:row-start-1',
                row.emphasis ? 'text-primary font-bold' : 'text-ink',
              )}
            >
              {row.value}
            </dd>
            <dd className="col-start-2 row-start-1 text-right text-xs font-medium @[26rem]/summary-card:col-start-3">
              {row.serviceScope ? (
                <Chip tone="muted">{row.reference}</Chip>
              ) : (
                <span
                  className={row.reference.startsWith('약관') ? 'text-primary' : 'text-ink-sub'}
                >
                  {row.reference}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
