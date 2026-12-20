import type { ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ROUTES } from '@/constants/routes';

/**
 * 05-2 / 05-3 빈 상태: 동그란 아이콘 + 제목 + 설명 + [보험 상품 보기] [내 조건으로 추천받기]
 * TODO(17 맞춤 추천): 추천 화면이 생기면 두 번째 버튼 연결
 */
export function EmptyGuide({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
}) {
  const navigate = useNavigate();
  return (
    <Card padding="none" className="flex flex-col items-center px-6 py-14 text-center">
      <span className="bg-primary-light text-primary flex size-12 items-center justify-center rounded-full">
        <Icon size={22} />
      </span>
      <h2 className="text-ink mt-5 text-base font-bold">{title}</h2>
      <p className="text-ink-sub mt-2 text-sm">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="outline" className="w-36" onClick={() => navigate(ROUTES.PRODUCTS)}>
          보험 상품 보기
        </Button>
        <Button className="w-36" disabled title="맞춤 추천 화면 준비 중">
          내 조건으로 추천받기
        </Button>
      </div>
    </Card>
  );
}
