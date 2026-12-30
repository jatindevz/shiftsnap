import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const url = 'http://127.0.0.1:56721';
const client = () =>
  createClient(url, process.env.EXPO_PUBLIC_LOCAL_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const [a, b, c] = [client(), client(), client()];
async function register(db) {
  const { data, error } = await db.auth.signUp({
    email: 'shift-' + randomUUID() + '@example.com',
    password: randomUUID(),
  });
  assert.ifError(error);
  return data.user.id;
}
const aId = await register(a),
  bId = await register(b);
const snapshot = { v: 1, notes: 'private' };
assert.ifError((await a.from('shift_backups').upsert({ owner: aId, snapshot })).error);
assert.deepEqual((await a.from('shift_backups').select('snapshot').single()).data.snapshot, snapshot);
assert.deepEqual((await b.from('shift_backups').select()).data, []);
assert.ok((await b.from('shift_backups').upsert({ owner: aId, snapshot })).error);
assert.ok((await c.from('shift_backups').select()).error);
assert.ifError(
  (await a.from('shift_shares').upsert({ owner: aId, recipient: bId, availability: { v: 1 } })).error,
);
assert.deepEqual((await b.from('shift_shares').select('availability').single()).data.availability, {
  v: 1,
});
assert.deepEqual((await b.from('shift_shares').delete().eq('owner', aId).select()).data, []);
assert.ifError((await a.from('shift_shares').delete().eq('owner', aId)).error);
assert.deepEqual((await b.from('shift_shares').select()).data, []);
assert.ifError((await a.from('shift_backups').delete().eq('owner', aId)).error);
await Promise.all([a.auth.signOut(), b.auth.signOut()]);
console.log('Local sign-in, backup ownership, partner read access and revocation passed.');
