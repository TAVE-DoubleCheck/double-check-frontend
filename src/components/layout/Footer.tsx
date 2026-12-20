import { ArrowUpRightIcon, SendIcon } from '@/components/icons';
import { Logo } from '@/components/layout/Logo';

/**
 * 큰 푸터 (로그인·회원가입 제외 모든 화면)
 * TODO: 링크 주소가 정해지면 href 채우기
 */
const FOOTER_MENUS = [
  { title: '서비스', links: ['더블체크 소개', '미니 보험 둘러보기'] },
  { title: '이용 안내', links: ['가입 안내', '보험금 청구 안내'] },
  { title: '고객지원', links: ['자주 묻는 질문', '문의하기'] },
];

export function Footer() {
  return (
    <footer className="mx-auto w-full max-w-[1770px] px-4 pt-16 pb-10 sm:px-8 lg:px-[75px]">
      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-10">
        <Logo />
        <p className="text-ink-sub text-sm">필요한 순간, 한 번 더 안심.</p>
      </div>

      <div className="flex flex-wrap justify-between gap-10 pt-10">
        <a href="#" className="flex items-start gap-4">
          <span className="bg-primary flex size-14 shrink-0 items-center justify-center rounded-full text-white">
            <SendIcon size={22} />
          </span>
          <span className="pt-1.5">
            <span className="text-ink flex items-center gap-1 text-[15px] font-semibold">
              더블체크에 문의하기 <ArrowUpRightIcon size={14} />
            </span>
            <span className="text-ink-sub mt-1 block text-[13px]">
              문의를 남기면 담당자가 답변드려요
            </span>
          </span>
        </a>

        <div className="flex flex-wrap gap-x-6 gap-y-8 lg:gap-x-24">
          {FOOTER_MENUS.map((menu) => (
            <div key={menu.title}>
              <p className="text-ink mb-5 text-[15px] font-semibold">{menu.title}</p>
              <ul className="space-y-4">
                {menu.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-ink-sub hover:text-ink text-[15px]">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <p
        aria-hidden
        className="text-surface mt-14 text-center text-[min(13vw,250px)] leading-none font-black tracking-tight select-none"
      >
        doublecheck
      </p>

      <div className="text-ink-sub mt-10 flex flex-wrap justify-between gap-3 text-[13px]">
        <span>© 2026 Doublecheck</span>
        <span className="flex gap-4 sm:gap-8">
          <a href="#" className="hover:text-ink">
            이용약관
          </a>
          <a href="#" className="hover:text-ink">
            개인정보처리방침
          </a>
        </span>
      </div>
    </footer>
  );
}
