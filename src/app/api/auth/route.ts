import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { consumeAuthAttempt, getVaultCredential } from '@/lib/vault-auth';
import { sign, verifyPassword, encryptionKey } from '@/lib/crypto';
import { ApiError, authenticated, body, failure, json, sameOrigin } from '@/lib/http';
export const runtime = 'nodejs';
export async function GET() {
  try {
    return json({ authenticated: await authenticated() });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = await body(request);
    if (typeof input.password !== 'string' || input.password.length > 1024)
      throw new ApiError(400, 'Mật khẩu không hợp lệ.');
    const credential = await getVaultCredential();
    if (!credential)
      throw new ApiError(
        503,
        'Hãy cấu hình VAULT_PASSWORD_HASH trong biến môi trường để khởi tạo két.',
      );
    encryptionKey();
    if (!(await consumeAuthAttempt()))
      throw new ApiError(429, 'Đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.');
    if (!verifyPassword(input.password, credential.passwordHash))
      throw new ApiError(401, 'Mật khẩu mở két chưa đúng.');
    const payload = `${Date.now() + 60 * 60 * 1000}.${randomBytes(16).toString('hex')}`;
    (await cookies()).set(
      'savepass_session',
      `${payload}.${sign(`${payload}.${credential.passwordHash}`)}`,
      {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 3600,
        path: '/',
      },
    );
    return json({ authenticated: true });
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    (await cookies()).delete('savepass_session');
    return json({ authenticated: false });
  } catch (e) {
    return failure(e);
  }
}
