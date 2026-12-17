import { PageHeader } from '@/components/common/PageHeader';

interface Props {
  title: string;
  /** 참고용 메모 (화면에는 안 보임) */
  figma?: string;
  owner?: 'FE A' | 'FE B';
  todos?: string[];
}

/** 아직 구현 전인 페이지 자리표시. 제목만 보여줘요. 화면 작업 시작하면 실제 UI로 교체하세요. */
export function PagePlaceholder({ title }: Props) {
  return <PageHeader title={title} />;
}
