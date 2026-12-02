import { z } from 'zod';
export const categories = ['Công việc', 'Cá nhân', 'Mạng xã hội', 'Tài chính', 'Khác'] as const;
export const entrySchema = z.object({
  title: z.string().trim().min(1).max(100),
  username: z.string().trim().max(254).default(''),
  website: z
    .string()
    .trim()
    .max(2048)
    .refine((v) => {
      if (!v) return true;
      try {
        return ['https:', 'http:'].includes(new URL(v).protocol);
      } catch {
        return false;
      }
    }, 'URL phải bắt đầu bằng https:// hoặc http://'),
  password: z.string().min(1).max(1024),
  category: z.enum(categories),
  notes: z.string().max(5000).default(''),
});
export function strength(password: string) {
  let score = 0;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-zA-Z0-9]/.test(password)) score++;
  return score;
}
