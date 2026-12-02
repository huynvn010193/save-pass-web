import 'server-only';
import { MongoClient } from 'mongodb';

declare global {
  var mongoPromise: Promise<MongoClient> | undefined;
}
export async function database() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Chưa cấu hình MONGODB_URI trong .env.local.');
  if (!global.mongoPromise) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 10 });
    global.mongoPromise = client.connect().catch((error) => {
      global.mongoPromise = undefined;
      throw error;
    });
  }
  return (await global.mongoPromise).db(process.env.MONGODB_DB || 'save-pass');
}
export async function passwords() {
  return (await database()).collection(process.env.MONGODB_COLLECTION || 'save-pass-table');
}
