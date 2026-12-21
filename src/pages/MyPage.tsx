import { PagePlaceholder } from '@/components/common/PagePlaceholder';

export function MyPage() {
  return (
    <PagePlaceholder
      figma="01-1 · 07-1 프로필 메뉴"
      title="마이페이지"
      owner="FE B"
      todos={[
        '내 정보 보기',
        '이메일·비밀번호 바꾸기 (?tab=password 로 들어오면 비밀번호 탭)',
        '현재 비밀번호 틀림(401)이 로그아웃으로 튕기지 않게 처리',
      ]}
    />
  );
}
