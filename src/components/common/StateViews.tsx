import { Button } from '@/components/common/Button';
import { Spinner } from '@/components/common/Spinner';
import { InfoIcon } from '@/components/icons';

/** 화면 4단계 "예외 상태"용: 로딩 / 데이터 없음 / 오류 */

export function LoadingState({ message = '불러오는 중이에요' }: { message?: string }) {
  return (
    <div className="text-ink-sub flex flex-col items-center justify-center gap-3 py-16 text-sm">
      <Spinner className="text-primary" size={28} />
      {message}
    </div>
  );
}

export function EmptyState({ message = '아직 내용이 없어요' }: { message?: string }) {
  return <div className="text-ink-muted py-12 text-center text-sm">{message}</div>;
}

export function ErrorState({
  message = '정보를 불러오지 못했어요.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm">
      <InfoIcon size={28} className="text-danger" />
      <p className="text-ink-sub">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
