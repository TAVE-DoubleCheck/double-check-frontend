const EMAIL_PATTERN = /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]+$/i;

export function getEmailError(email: string) {
  if (!email) return '이메일을 입력해 주세요.';
  if (!EMAIL_PATTERN.test(email)) return '올바른 이메일 주소를 입력해 주세요.';
}

export function getBirthDateError(birthDate: string, systemDate: string) {
  if (!birthDate) return '생년월일을 선택해 주세요.';

  const date = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== birthDate) {
    return '올바른 생년월일을 선택해 주세요.';
  }
  if (birthDate > systemDate) return '시스템 날짜 이후의 생년월일은 선택할 수 없습니다.';
}
