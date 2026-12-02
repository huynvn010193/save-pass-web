import { ObjectId } from 'mongodb';
import { passwords } from '@/lib/db';
import { encrypt } from '@/lib/crypto';
import { authorize, body, failure, json, ApiError } from '@/lib/http';
import { entrySchema, strength } from '@/lib/validation';
type Context = { params: Promise<{ id: string }> };
async function entryId(context: Context) { const { id } = await context.params; if (!/^[a-f0-9]{24}$/i.test(id)) throw new ApiError(400, 'ID không hợp lệ.'); return new ObjectId(id); }
export async function PUT(request: Request, context: Context) {
  try {
    await authorize(request); const id = await entryId(context);
    const parsed = entrySchema.safeParse(await body(request));
    if (!parsed.success) throw new ApiError(400, parsed.error.issues[0].message);
    const { password, notes, ...data } = parsed.data;
    const result = await (await passwords()).updateOne({ _id: id }, { $set: { ...data, secret: encrypt(JSON.stringify({ password, notes })), strength: strength(password), updatedAt: new Date().toISOString() } });
    if (!result.matchedCount) throw new ApiError(404, 'Không tìm thấy tài khoản.');
    return json({ ok: true });
  } catch (e) { return failure(e); }
}
export async function PATCH(request: Request, context: Context) {
  try { await authorize(request); const id = await entryId(context); const input = await body(request); if (typeof input.favorite !== 'boolean') throw new ApiError(400, 'Giá trị không hợp lệ.'); const result = await (await passwords()).updateOne({ _id: id }, { $set: { favorite: input.favorite } }); if (!result.matchedCount) throw new ApiError(404, 'Không tìm thấy tài khoản.'); return json({ ok: true }); } catch (e) { return failure(e); }
}
export async function DELETE(request: Request, context: Context) {
  try { await authorize(request); const result = await (await passwords()).deleteOne({ _id: await entryId(context) }); if (!result.deletedCount) throw new ApiError(404, 'Không tìm thấy tài khoản.'); return json({ ok: true }); } catch (e) { return failure(e); }
}
