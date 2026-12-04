import { ObjectId } from 'mongodb';
import { encrypt } from '@/lib/crypto';
import { ApiError, authorize, body, failure, json } from '@/lib/http';
import { noteSchema } from '@/lib/notes';
import { notesCollection, readNote } from '@/lib/notes-db';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await authorize(request);
    const records = await (
      await notesCollection()
    )
      .find({})
      .sort({ updatedAt: -1, _id: -1 })
      .toArray();
    return json({ notes: records.map(readNote) });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    await authorize(request);
    const parsed = noteSchema.safeParse(await body(request, 100000));
    if (!parsed.success) throw new ApiError(400, parsed.error.issues[0].message);
    const now = new Date().toISOString();
    const result = await (
      await notesCollection()
    ).insertOne({
      _id: new ObjectId(),
      secret: encrypt(JSON.stringify(parsed.data)),
      createdAt: now,
      updatedAt: now,
    });
    return json({ id: result.insertedId.toString() }, 201);
  } catch (error) {
    return failure(error);
  }
}
