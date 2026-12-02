import { ObjectId } from 'mongodb';
import { passwords } from '@/lib/db';
import { decrypt } from '@/lib/crypto';
import { authorize, ApiError, failure, json } from '@/lib/http';
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await authorize(request);
    const { id } = await context.params;
    if (!/^[a-f0-9]{24}$/i.test(id)) throw new ApiError(400, 'ID không hợp lệ.');
    const entry = await (await passwords()).findOne({ _id: new ObjectId(id) });
    if (!entry) throw new ApiError(404, 'Không tìm thấy tài khoản.');
    return json(JSON.parse(decrypt(entry.secret)));
  } catch (e) {
    return failure(e);
  }
}
