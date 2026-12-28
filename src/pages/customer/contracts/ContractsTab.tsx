import { useState } from 'react';
import { getErrorMessage } from '@/api/client';
import { InfoBox } from '@/components/common/InfoBox';
import { DocumentIcon } from '@/components/icons';
import { useSetAutoTransfer } from '@/hooks/useInsuranceQueries';
import type { Contract, Installment } from '@/types/contract';
import { formatWon } from '@/utils/format';
import {
  ContractListCard,
  ContractSummaryCard,
  PaymentHistoryCard,
  StatusHistoryCard,
} from './ContractPanels';
import { EmptyGuide } from './EmptyGuide';
import { PayPremiumDialog } from './PayPremiumDialog';

/**
 * 05-1 내 보험 · 내 계약 탭 (13 계약 실효 상태 포함)
 * 왼쪽: 계약 요약 + 납입 진행률 + 자동이체 / 보험료 납부 내역
 * 오른쪽: 계약 목록(선택) / 상태 이력
 */
export function ContractsTab({
  contracts,
  selectedId,
  onSelect,
}: {
  contracts: Contract[];
  selectedId: string | null;
  onSelect: (contractId: string) => void;
}) {
  const [paying, setPaying] = useState<Installment | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const setAutoTransfer = useSetAutoTransfer();

  if (contracts.length === 0) {
    return (
      <EmptyGuide
        icon={DocumentIcon}
        title="아직 가입한 보험이 없어요"
        description="내 조건에 맞는 상품부터 찾아볼까요?"
      />
    );
  }

  const contract = contracts.find(({ id }) => id === selectedId) ?? contracts[0];

  const handleSelect = (contractId: string) => {
    setNotice(null);
    setAutoTransfer.reset();
    onSelect(contractId);
  };

  const handlePaid = (updated: Contract, installment: Installment) => {
    setPaying(null);
    setNotice(
      contract.status === 'APPLIED' && updated.status === 'ACTIVE'
        ? `첫 회차 보험료 ${formatWon(installment.amount)}을 냈어요. 계약이 유지 상태가 되어 보장이 시작됐어요.`
        : `${installment.no}회차 보험료 ${formatWon(installment.amount)}을 냈어요.`,
    );
  };

  return (
    <div className="space-y-5">
      {contract.status === 'LAPSED' && contract.lapse && (
        <InfoBox tone="alert" title="보험료를 내지 않아 계약이 실효되었습니다">
          {contract.lapse.installmentDueDate} 청구서가 유예기간 {contract.lapse.graceEndDate}까지
          납입되지 않았습니다. 지금은 보장과 보험금 청구가 불가합니다.
        </InfoBox>
      )}
      {notice && (
        <div role="status">
          <InfoBox tone="success">{notice}</InfoBox>
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,366px)]">
        <div className="min-w-0 space-y-5">
          <ContractSummaryCard
            contract={contract}
            isTogglingAutoTransfer={setAutoTransfer.isPending}
            autoTransferError={
              setAutoTransfer.isError
                ? getErrorMessage(setAutoTransfer.error, '자동이체 설정을 바꾸지 못했어요.')
                : undefined
            }
            onToggleAutoTransfer={(enabled) =>
              setAutoTransfer.mutate({ contractId: contract.contractId, enabled })
            }
          />
          <PaymentHistoryCard contract={contract} onPay={setPaying} />
        </div>
        <div className="min-w-0 space-y-5">
          <ContractListCard
            contracts={contracts}
            selectedId={contract.id}
            onSelect={handleSelect}
          />
          <StatusHistoryCard contract={contract} />
        </div>
      </div>

      {paying && (
        <PayPremiumDialog
          contract={contract}
          installment={paying}
          onClose={() => setPaying(null)}
          onPaid={handlePaid}
        />
      )}
    </div>
  );
}
