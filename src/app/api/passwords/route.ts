import { passwords } from '@/lib/db';
import { encrypt } from '@/lib/crypto';
import { authorize, body, failure, json, ApiError } from '@/lib/http';
import { entrySchema, strength } from '@/lib/validation';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    await authorize(request);
    const records = await (
      await passwords()
    )
      .find(
        {},
        {
          projection: {
            title: 1,
            username: 1,
            website: 1,
            category: 1,
            strength: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
      )
      .sort({ updatedAt: -1 })
      .toArray();
    return json({
      entries: records.map(({ _id, ...record }) => ({ ...record, id: _id.toString() })),
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    await authorize(request);
    const parsed = entrySchema.safeParse(await body(request));
    if (!parsed.success) throw new ApiError(400, parsed.error.issues[0].message);
    const { password, notes, ...data } = parsed.data;
    const now = new Date().toISOString();
    const result = await (
      await passwords()
    ).insertOne({
      ...data,
      secret: encrypt(JSON.stringify({ password, notes })),
      strength: strength(password),
      createdAt: now,
      updatedAt: now,
    });
    return json({ id: result.insertedId.toString() }, 201);
  } catch (e) {
    return failure(e);
  }
}
