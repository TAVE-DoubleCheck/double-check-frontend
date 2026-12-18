export type ProductCategory = 'all' | 'whole-life' | 'disease';
export type ProductAvailability = 'all' | 'available';

export interface InsuranceProduct {
  id: string;
  disclosureCode: string;
  name: string;
  plan: '1종' | '2종';
  refund: '50%형' | '표준형';
  term: '종신' | '90·100세';
  canSubscribe: boolean;
  supportsSimulation: boolean;
}

// 4차 Figma의 상품 코드와 가입 가능 상태를 사용하는 화면용 목업.
export const products: InsuranceProduct[] = [
  {
    id: '4008300',
    disclosureCode: 'P400083',
    name: '(무)하나로50%1종종신',
    plan: '1종',
    refund: '50%형',
    term: '종신',
    canSubscribe: true,
    supportsSimulation: true,
  },
  {
    id: '4008400',
    disclosureCode: 'P400084',
    name: '(무)하나로표준1종종신',
    plan: '1종',
    refund: '표준형',
    term: '종신',
    canSubscribe: true,
    supportsSimulation: true,
  },
  {
    id: '4008500',
    disclosureCode: 'P400085',
    name: '(무)하나로50%2종종신',
    plan: '2종',
    refund: '50%형',
    term: '종신',
    canSubscribe: true,
    supportsSimulation: true,
  },
  {
    id: '4008600',
    disclosureCode: 'P400086',
    name: '(무)하나로표준2종종신',
    plan: '2종',
    refund: '표준형',
    term: '종신',
    canSubscribe: true,
    supportsSimulation: true,
  },
  {
    id: '4008700',
    disclosureCode: 'P400087',
    name: '(무)하나로50%1종',
    plan: '1종',
    refund: '50%형',
    term: '90·100세',
    canSubscribe: false,
    supportsSimulation: false,
  },
  {
    id: '4008800',
    disclosureCode: 'P400088',
    name: '(무)하나로표준1종',
    plan: '1종',
    refund: '표준형',
    term: '90·100세',
    canSubscribe: false,
    supportsSimulation: false,
  },
  {
    id: '4008900',
    disclosureCode: 'P400089',
    name: '(무)하나로50%2종',
    plan: '2종',
    refund: '50%형',
    term: '90·100세',
    canSubscribe: false,
    supportsSimulation: false,
  },
  {
    id: '4009000',
    disclosureCode: 'P400090',
    name: '(무)하나로표준2종',
    plan: '2종',
    refund: '표준형',
    term: '90·100세',
    canSubscribe: false,
    supportsSimulation: false,
  },
];

export const defaultProductId = '4008400';
export const productDisclosureUrl = 'https://epostlife.go.kr/ASISDM00AT.do';

export const enrollmentType = (product: InsuranceProduct) =>
  product.plan === '1종' ? '일반' : '간편';

export const subscriptionLabel = (product: InsuranceProduct) =>
  product.canSubscribe ? '가입 가능' : '현재 가입불가';

export function matchesCategory(product: InsuranceProduct, category: ProductCategory) {
  return category === 'all' || (category === 'whole-life' && product.term === '종신');
}
