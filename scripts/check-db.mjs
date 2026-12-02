import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', {
  serverSelectionTimeoutMS: 5000,
});
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || 'save-pass');
  await db.command({ ping: 1 });
  console.log(
    `Đã kết nối database ${db.databaseName}, collection ${process.env.MONGODB_COLLECTION || 'save-pass-table'}.`,
  );
} catch {
  console.error(
    'Không kết nối được MongoDB. Kiểm tra MONGODB_URI, tài khoản và IP allowlist nếu dùng Atlas.',
  );
  process.exitCode = 1;
} finally {
  await client.close();
}
