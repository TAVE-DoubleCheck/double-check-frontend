import { useNavigate } from 'react-router-dom';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import { claimDetailPath, ROUTES } from '@/constants/routes';
import { selectedClaim } from './selectedClaim';

type ReviewTab = 'list' | 'death' | 'detail';

const TABS: TabItem<ReviewTab>[] = [
  { value: 'list', label: '청구 목록' },
  { value: 'death', label: '사망 청구 접수' },
  { value: 'detail', label: '심사 상세' },
];

/**
 * 청구 심사 화면(07·08·09) 공통 탭: 청구 목록 / 사망 청구 접수 / 심사 상세
 * 탭마다 주소가 달라서 새로고침·뒤로가기가 자연스러워요.
 */
export function ClaimReviewTabs({ value }: { value: ReviewTab }) {
  const navigate = useNavigate();

  const handleChange = (tab: ReviewTab) => {
    if (tab === value) return;
    if (tab === 'list') navigate(ROUTES.ADMIN_CLAIMS);
    if (tab === 'death') navigate(ROUTES.ADMIN_DEATH_CLAIM_NEW);
    if (tab === 'detail') {
      const claimId = selectedClaim.get();
      navigate(claimId ? claimDetailPath(claimId) : ROUTES.ADMIN_CLAIMS);
    }
  };

  return <Tabs items={TABS} value={value} onChange={handleChange} />;
}
