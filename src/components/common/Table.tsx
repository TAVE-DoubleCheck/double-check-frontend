import type { ReactNode } from 'react';
import { EmptyState } from '@/components/common/StateViews';
import { cn } from '@/utils/cn';

/**
 * 표 (청구 목록, 지급, 보험료 납부 내역, 내 청구)
 * 머리줄은 연회색 둥근 띠, 행은 아래 구분선.
 *
 * 사용 예:
 *   <Table
 *     columns={[{ key: 'id', header: '청구번호', render: (c) => <b>{c.id}</b> }]}
 *     rows={claims}
 *     rowKey={(c) => c.id}
 *   />
 */
export interface TableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: string;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  /** 강조할 행 (방금 처리한 건 등) */
  highlightRow?: (row: T) => boolean;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

const ALIGN_CLASS = { left: 'text-left', right: 'text-right', center: 'text-center' };

export function Table<T>({
  columns,
  rows,
  rowKey,
  highlightRow,
  onRowClick,
  emptyMessage = '표시할 항목이 없습니다.',
}: TableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key}
                style={{ width: column.width }}
                className={cn(
                  'bg-surface text-ink-sub h-10 px-4 text-[13px] font-medium',
                  ALIGN_CLASS[column.align ?? 'left'],
                  index === 0 && 'rounded-l-lg',
                  index === columns.length - 1 && 'rounded-r-lg',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                highlightRow?.(row) && 'bg-primary-light/70',
                onRowClick && 'hover:bg-surface cursor-pointer',
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    'border-line text-ink h-14 border-b px-4',
                    ALIGN_CLASS[column.align ?? 'left'],
                  )}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <EmptyState message={emptyMessage} />}
    </div>
  );
}
