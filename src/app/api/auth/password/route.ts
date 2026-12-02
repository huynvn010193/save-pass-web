import { cookies } from 'next/headers';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { ApiError, authorize, body, failure, json } from '@/lib/http';
import { isValidCreatedPassword } from '@/lib/password-policy';
import { consumeAuthAttempt, getVaultCredential, vaultCredentials } from '@/lib/vault-auth';
export const runtime = 'nodejs';

export async function PUT(request: Request) {
  try {
    await authorize(request);
    const input = await body(request);
    if (
      !input ||
      typeof input.currentPassword !== 'string' ||
      !input.currentPassword ||
      input.currentPassword.length > 1024 ||
      typeof input.newPassword !== 'string' ||
      typeof input.confirmPassword !== 'string'
    ) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận.');
    }
    if (!isValidCreatedPassword(input.newPassword))
      throw new ApiError(
        400,
        'Mật khẩu mới cần 12–1024 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt và không có khoảng trắng.',
      );
    if (input.newPassword !== input.confirmPassword)
      throw new ApiError(400, 'Mật khẩu xác nhận chưa khớp.');
    if (input.currentPassword === input.newPassword)
      throw new ApiError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại.');
    if (!(await consumeAuthAttempt()))
      throw new ApiError(429, 'Đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.');
    const credential = await getVaultCredential();
    if (!credential || !verifyPassword(input.currentPassword, credential.passwordHash))
      throw new ApiError(400, 'Mật khẩu hiện tại chưa đúng.');
    const result = await (
      await vaultCredentials()
    ).updateOne(
      { _id: 'primary', passwordHash: credential.passwordHash },
      {
        $set: {
          passwordHash: hashPassword(input.newPassword),
          updatedAt: new Date().toISOString(),
        },
      },
    );
    if (!result.matchedCount)
      throw new ApiError(409, 'Mật khẩu vừa được thay đổi. Vui lòng đăng nhập lại.');
    // Every issued session is bound to the previous hash and is now invalid.
    (await cookies()).delete('savepass_session');
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
