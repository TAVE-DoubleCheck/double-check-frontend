import { Button } from '@/components/common/Button';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { PAGE_SIZE } from '@/hooks/useSystemQueries';

/** 이전 · 1 / 3 · 다음. 한 쪽뿐이면 안 보임 */
export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pageCount = Math.ceil(total / PAGE_SIZE);
  if (pageCount <= 1) return null;
  return (
    <div className="text-ink-sub mt-4 flex items-center justify-center gap-3 text-[13px]">
      <Button
        variant="ghost"
        size="sm"
        aria-label="이전 쪽"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeftIcon size={16} />
      </Button>
      {page + 1} / {pageCount}
      <Button
        variant="ghost"
        size="sm"
        aria-label="다음 쪽"
        disabled={page + 1 >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRightIcon size={16} />
      </Button>
    </div>
  );
}
