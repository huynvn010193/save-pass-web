import 'server-only';
import { database } from './db';

type VaultCredential = { _id: string; passwordHash: string; updatedAt: string };
export async function vaultCredentials() {
  return (await database()).collection<VaultCredential>('save-pass-vault-settings');
}

// Bootstrap from the environment once; MongoDB becomes the source of truth after that.
export async function getVaultCredential(): Promise<VaultCredential | null> {
  const collection = await vaultCredentials();
  const existing = await collection.findOne({ _id: 'primary' });
  if (existing) return existing;
  const initialHash = process.env.VAULT_PASSWORD_HASH;
  if (!initialHash) return null;
  try {
    return await collection.findOneAndUpdate(
      { _id: 'primary' },
      { $setOnInsert: { passwordHash: initialHash, updatedAt: new Date().toISOString() } },
      { upsert: true, returnDocument: 'after' },
    );
  } catch (error) {
    // Another instance may have initialized the same vault concurrently.
    if ((error as { code?: number }).code === 11000) return collection.findOne({ _id: 'primary' });
    throw error;
  }
}

export async function consumeAuthAttempt() {
  const attempts = (await database()).collection<{ _id: number; count: number }>(
    'save-pass-auth-attempts',
  );
  const bucket = Math.floor(Date.now() / (15 * 60 * 1000));
  const counter = await attempts.findOneAndUpdate(
    { _id: bucket },
    { $inc: { count: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  await attempts.deleteMany({ _id: { $lt: bucket } });
  return (counter?.count ?? 99) <= 10;
}
