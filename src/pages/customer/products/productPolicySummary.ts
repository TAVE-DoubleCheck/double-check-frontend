import { formatWon } from '@/utils/format';
import type { InsuranceProduct } from './productCatalog';

export interface PolicySummaryRow {
  label: string;
  value: string;
  reference: string;
  emphasis?: boolean;
  serviceScope?: boolean;
}

export interface PolicySummarySection {
  title: string;
  rows: PolicySummaryRow[];
}

// 백엔드 seed/product_seed.sql: 40세 남성, 종신, 20년납, 가입금액 1,000만 원 기준.
// 실제 API 연동 전 표시용이며 실시간 보험료 견적은 아니다.
const exampleUnitPremium: Record<string, number> = {
  '4008300': 21_790,
  '4008400': 23_600,
  '4008500': 24_080,
  '4008600': 26_020,
};

// 백엔드 seed/reference_seed.sql의 공통 약관 조항을 참고한 목업.
const evidence = [
  { label: '사망보험금 지급', reference: '약관 제3조·별표1' },
  { label: '보험료 납입면제', reference: '약관 제4조 제1항' },
  { label: '보험금을 지급하지 않는 사유', reference: '약관 제5조' },
];

// product_version.terms_url의 공시 URL. API 연동 시 상품 버전의 URL을 사용한다.
export function getProductPolicySummary(product: InsuranceProduct) {
  if (!product.refund) return undefined;

  const isStandard = product.refund === '표준형';
  const isWholeLife = product.term === '종신';
  const unitPremium = exampleUnitPremium[product.id];
  const sections: PolicySummarySection[] = [
    {
      title: '보장 내용',
      rows: [
        {
          label: '사망했을 때',
          value: '보험기간 중 사망보험금 지급 (서비스 기준: 가입금액)',
          reference: '약관 제3조·별표1',
        },
        {
          label: '장해 50% 이상',
          value: '납입기간 중 동일한 원인의 장해지급률 합산 50% 이상이면 다음 회차부터 납입면제',
          reference: '약관 제4조 제1항',
        },
      ],
    },
    {
      title: '가입 조건',
      rows: [
        {
          label: '나이',
          value: product.plan === '1종' ? '15~70세' : '남 20~66세 · 여 20~70세',
          reference: '요율표 기준',
        },
        {
          label: '납입기간',
          value: product.canSubscribe ? '10·15·20·30년납 · 80세납' : '서비스 가입 대상 아님',
          reference: '요율표 기준',
        },
        {
          label: '가입금액',
          value: product.canSubscribe ? '1,000만 ~ 1억 원 (서비스 기준)' : '서비스 가입 대상 아님',
          reference: '서비스 기준',
        },
      ],
    },
    {
      title: '보험료 예시',
      rows: [
        {
          label: '기준',
          value: unitPremium
            ? '보험나이 40세 · 남성 · 20년납 · 5,000만 원'
            : '현재 서비스 가입 대상 아님',
          reference: '요율표 기준',
        },
        {
          label: '월 보험료',
          value: unitPremium ? `${formatWon(unitPremium * 5)} (예시)` : '보험료 예시 미제공',
          reference: '요율표 기준',
          emphasis: Boolean(unitPremium),
        },
      ],
    },
    {
      title: '해약환급금 유형',
      rows: [
        { label: '유형', value: product.refund, reference: '약관 제34조' },
        {
          label: '특징',
          value: isStandard
            ? '납입 중 해지 시 표준형 환급금 기준 적용 (환급금이 없을 수 있음)'
            : '납입 중 해지 시 표준형 예정 환급금의 50% 기준 적용',
          reference: '약관 제34조',
        },
        {
          label: isStandard ? '50%형과 비교' : '표준형과 비교',
          value: isStandard ? '동일 조건에서 보험료가 더 높음' : '동일 조건에서 보험료가 더 낮음',
          reference: '요율표 기준',
        },
      ],
    },
    {
      title: '주의할 점',
      rows: [
        {
          label: '보장 제외',
          value: '약관에서 정한 면책 사유에 해당하는 경우',
          reference: '약관 제5조',
        },
        {
          label: '다루지 않음',
          value: isWholeLife
            ? '특약 · 배당 · 플러스적립금'
            : '특약 · 배당 · 플러스보험기간 및 플러스적립금',
          reference: '서비스 기준(단순화)',
          serviceScope: true,
        },
      ],
    },
  ];

  return {
    headline: `사망보험금과 장해 50% 이상일 때 보험료 납입면제를 보장하는 ${product.refund} ${isWholeLife ? '종신보험' : '90·100세 만기 보험'}이에요.`,
    sections,
    evidence,
    termsUrl: `https://m.epostlife.go.kr/terms.do?p=${encodeURIComponent(product.disclosureCode)}&d=20261128`,
  };
}
