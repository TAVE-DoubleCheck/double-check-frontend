import { Chip, type ChipTone } from '@/components/common/Chip';
import {
  CLAIM_STATUS_LABEL,
  CONTRACT_STATUS_LABEL,
  type ClaimStatus,
  type ContractStatus,
} from '@/types/status';

/**
 * 계약·청구 상태 배지. 가입자·백오피스 화면에서 공통으로 사용.
 * 색은 시안의 상태 칩 5종에 맞춤 (Chip 참고)
 */
const CONTRACT_TONE: Record<ContractStatus, ChipTone> = {
  APPLIED: 'neutral',
  ACTIVE: 'neutral',
  PAID_UP: 'neutral',
  PREMIUM_WAIVED: 'info',
  LAPSED: 'dark',
  TERMINATED: 'muted',
  NOT_ESTABLISHED: 'muted',
};

const CLAIM_TONE: Record<ClaimStatus, ChipTone> = {
  RECEIVED: 'info',
  REVIEWING: 'outline',
  APPROVED: 'neutral',
  REJECTED: 'dark',
  PAID: 'neutral',
  CLOSED: 'muted',
};

type Props = { type: 'contract'; status: ContractStatus } | { type: 'claim'; status: ClaimStatus };

export function StatusBadge(props: Props) {
  if (props.type === 'contract') {
    return <Chip tone={CONTRACT_TONE[props.status]}>{CONTRACT_STATUS_LABEL[props.status]}</Chip>;
  }
  return <Chip tone={CLAIM_TONE[props.status]}>{CLAIM_STATUS_LABEL[props.status]}</Chip>;
}
