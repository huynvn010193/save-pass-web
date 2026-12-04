import { ObjectId } from 'mongodb';
import { encrypt } from '@/lib/crypto';
import { ApiError, authorize, body, failure, json } from '@/lib/http';
import { noteSchema } from '@/lib/notes';
import { notesCollection, readNote } from '@/lib/notes-db';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
async function noteId(context: Context) {
  const { id } = await context.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new ApiError(400, 'ID ghi chú không hợp lệ.');
  return new ObjectId(id);
}
export async function GET(request: Request, context: Context) {
  try {
    await authorize(request);
    const record = await (await notesCollection()).findOne({ _id: await noteId(context) });
    if (!record) throw new ApiError(404, 'Không tìm thấy ghi chú.');
    return json({ note: readNote(record) });
  } catch (error) {
    return failure(error);
  }
}
export async function PUT(request: Request, context: Context) {
  try {
    await authorize(request);
    const id = await noteId(context);
    const parsed = noteSchema.safeParse(await body(request, 100000));
    if (!parsed.success) throw new ApiError(400, parsed.error.issues[0].message);
    const result = await (
      await notesCollection()
    ).updateOne(
      { _id: id },
      {
        $set: { secret: encrypt(JSON.stringify(parsed.data)), updatedAt: new Date().toISOString() },
      },
    );
    if (!result.matchedCount) throw new ApiError(404, 'Không tìm thấy ghi chú.');
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    await authorize(request);
    const result = await (await notesCollection()).deleteOne({ _id: await noteId(context) });
    if (!result.deletedCount) throw new ApiError(404, 'Không tìm thấy ghi chú.');
    return json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
