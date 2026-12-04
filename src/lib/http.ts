import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { sign } from './crypto';
import { getVaultCredential } from './vault-auth';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(request.url);
  // Next.js may normalize the internal URL hostname; Host retains the browser-facing host.
  expected.host = request.headers.get('host') || expected.host;
  if (!origin || origin !== expected.origin) throw new ApiError(403, 'Yêu cầu không hợp lệ.');
}
export async function authenticated() {
  const token = (await cookies()).get('savepass_session')?.value;
  if (!token) return false;
  const [expires, nonce, signature] = token.split('.');
  if (
    !expires ||
    !nonce ||
    !signature ||
    !Number.isFinite(Number(expires)) ||
    Number(expires) <= Date.now()
  )
    return false;
  const credential = await getVaultCredential();
  if (!credential) return false;
  const expected = Buffer.from(sign(`${expires}.${nonce}.${credential.passwordHash}`));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function authorize(request: Request) {
  if (!(await authenticated())) throw new ApiError(401, 'Phiên đã hết hạn. Vui lòng mở khóa lại.');
  if (!['GET', 'HEAD'].includes(request.method)) sameOrigin(request);
}
export async function body(request: Request, maxLength = 20000) {
  const text = await request.text();
  if (text.length > maxLength) throw new ApiError(413, 'Dữ liệu quá lớn.');
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, 'JSON không hợp lệ.');
  }
}
export function failure(error: unknown) {
  if (error instanceof ApiError) return json({ error: error.message }, error.status);
  return json(
    { error: 'Không thể xử lý yêu cầu. Kiểm tra kết nối MongoDB và cấu hình .env.local.' },
    503,
  );
}
