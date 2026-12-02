export function passwordRequirements(password: string) {
  return [
    {
      id: 'length',
      label: 'Từ 12 đến 1024 ký tự',
      met: password.length >= 12 && password.length <= 1024,
    },
    { id: 'uppercase', label: 'Có chữ hoa (A–Z)', met: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'Có chữ thường (a–z)', met: /[a-z]/.test(password) },
    { id: 'number', label: 'Có chữ số (0–9)', met: /[0-9]/.test(password) },
    {
      id: 'symbol',
      label: 'Có ký tự đặc biệt (ví dụ: ! @ # $)',
      met: /[^\p{L}\p{N}\s]/u.test(password),
    },
    {
      id: 'whitespace',
      label: 'Không có khoảng trắng',
      met: password.length > 0 && !/\s/u.test(password),
    },
  ];
}
export function isValidCreatedPassword(password: string) {
  return passwordRequirements(password).every((requirement) => requirement.met);
}
