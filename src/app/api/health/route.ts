import { database } from '@/lib/db';
import { authorize, json, failure } from '@/lib/http';
export async function GET(request: Request) {
  try {
    await authorize(request);
    await (await database()).command({ ping: 1 });
    return json({ connected: true });
  } catch (e) {
    return failure(e);
  }
}
