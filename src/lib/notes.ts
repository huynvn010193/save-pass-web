import { z } from 'zod';

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề.').max(120, 'Tiêu đề tối đa 120 ký tự.'),
  account: z.string().trim().max(254, 'Tài khoản tối đa 254 ký tự.').default(''),
  content: z
    .string()
    .min(1, 'Vui lòng nhập nội dung.')
    .max(10000, 'Nội dung tối đa 10.000 ký tự.')
    .refine((value) => value.trim().length > 0, 'Vui lòng nhập nội dung.'),
});
export type NoteDraft = z.infer<typeof noteSchema>;
export type NoteRecord = NoteDraft & { id: string; createdAt: string; updatedAt: string };
