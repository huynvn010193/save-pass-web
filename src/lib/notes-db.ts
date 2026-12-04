import 'server-only';
import { ObjectId } from 'mongodb';
import { database } from './db';
import { decrypt } from './crypto';
import type { NoteDraft, NoteRecord } from './notes';

type StoredNote = { _id: ObjectId; secret: string; createdAt: string; updatedAt: string };
export async function notesCollection() {
  return (await database()).collection<StoredNote>('save-pass-notes');
}
export function readNote(record: StoredNote): NoteRecord {
  const content = JSON.parse(decrypt(record.secret)) as NoteDraft;
  return {
    id: record._id.toString(),
    title: content.title,
    account: content.account ?? '',
    content: content.content,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
