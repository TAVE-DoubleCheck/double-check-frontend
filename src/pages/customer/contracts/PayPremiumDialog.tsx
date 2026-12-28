import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { InfoBox } from '@/components/common/InfoBox';
import { usePayPremium } from '@/hooks/useInsuranceQueries';
import type { Contract, Installment } from '@/types/contract';
import { formatWon } from '@/utils/format';

/** 보험료 내기 확인 팝업. 성공하면 onPaid로 결과 계약을 넘겨요. */
export function PayPremiumDialog({
  contract,
  installment,
  onClose,
  onPaid,
}: {
  contract: Contract;
  installment: Installment;
  onClose: () => void;
  onPaid: (updated: Contract, installment: Installment) => void;
}) {
  const payPremium = usePayPremium();
  const isFirst = contract.status === 'APPLIED' && installment.no === 1;

  const handlePay = () => {
    payPremium.mutate(
      { contractId: contract.contractId, billId: installment.billId },
      { onSuccess: (updated) => onPaid(updated, installment) },
    );
  };

  const rows: [string, string][] = [
    ['계약', `${contract.id} ${contract.productName}`],
    ['회차', `${installment.no}회 (납입기일 ${installment.dueDate})`],
    ['금액', formatWon(installment.amount)],
  ];

  return (
    <Dialog title={`${installment.no}회차 보험료를 낼까요?`} onClose={onClose}>
      <dl className="bg-surface space-y-2.5 rounded-xl px-4 py-4 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-ink-sub shrink-0">{label}</dt>
            <dd className="text-ink text-right font-semibold break-keep">{value}</dd>
          </div>
        ))}
      </dl>
      {isFirst && (
        <InfoBox tone="info">첫 회차를 내면 계약이 유지 상태가 되고 보장이 시작돼요.</InfoBox>
      )}
      {payPremium.isError && (
        <p role="alert" className="text-danger text-[13px]">
          {getErrorMessage(payPremium.error, '보험료를 내지 못했어요. 잠시 후 다시 시도해 주세요.')}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="lg" onClick={onClose} disabled={payPremium.isPending}>
          취소
        </Button>
        <Button size="lg" isLoading={payPremium.isPending} onClick={handlePay}>
          {formatWon(installment.amount)} 내기
        </Button>
      </div>
    </Dialog>
  );
}
