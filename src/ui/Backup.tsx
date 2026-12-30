import { useEffect, useState } from 'react';
import { View } from 'react-native';
import FileUp from 'lucide-react-native/icons/file-up';
import FileDown from 'lucide-react-native/icons/file-down';
import Users from 'lucide-react-native/icons/users';
import ClipboardCopy from 'lucide-react-native/icons/clipboard-copy';
import * as Clipboard from 'expo-clipboard';
import {
  Data,
  monthTitle,
  monthDays,
  sharedWindows,
  time,
  dayTitle,
  availabilityFor,
  availability,
  readData,
} from '../model';
import { set, commit, failure, get, toast, useApp } from '../store';
import { choose, textOf } from '../files';
import { sendFile } from '../device';
import { Card, Section, T, Field, Muted, Notice, Btn, Item, MonthNav, spread, c, line } from './kit';
import { createClient } from '@supabase/supabase-js';

const apiKey = process.env.EXPO_PUBLIC_LOCAL_KEY;
const db = apiKey
  ? createClient('http://127.0.0.1:56721', apiKey, {
      auth: { persistSession: false, detectSessionInUrl: false, autoRefreshToken: false },
      global: {
        fetch: async (input, init) => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 9000);
          try {
            return await fetch(input, { ...init, signal: controller.signal });
          } finally {
            clearTimeout(timeout);
          }
        },
      },
    })
  : undefined;

export function Backup({ partner = false }: { partner?: boolean }) {
  const { data, day } = useApp();
  const [pending, stage] = useState<Data | null>(null);
  const [error, warn] = useState(''),
    [busy, wait] = useState(false);
  const [sign, show] = useState(false),
    [email, em] = useState(''),
    [pass, pw] = useState('');
  const [id, login] = useState(''),
    [other, to] = useState('');
  useEffect(() => {
    db?.auth
      .getSession()
      .then((res) => login(res.data.session?.user.id || ''))
      .catch(failure);
  }, []);
  const shared = partner
    ? monthDays(day)
        .map((date) => ({ date, free: sharedWindows(data, date) }))
        .filter((x) => x.free.length)
    : [];
  async function run(action: () => Promise<void>) {
    if (busy) return;
    warn('');
    wait(true);
    try {
      await action();
    } catch (e) {
      const message = e instanceof Error ? e.message : String((e as any)?.message || '');
      warn(
        /fetch|network|connect|abort/i.test(message)
          ? 'Can’t reach your computer. Check Docker and the USB connection.'
          : message.slice(0, 140) || 'Could not complete this action.',
      );
    } finally {
      wait(false);
    }
  }
  function receive(value: unknown) {
    try {
      if (partner) {
        const p = availability.parse(value);
        commit({ ...get().data, partner: p }, 'Schedule loaded', false);
        const next = Object.keys(p.shifts).sort();
        if (next.length) set({ day: next[Math.floor(next.length / 2)] });
      } else stage(readData(value));
    } catch {
      throw Error(
        partner
          ? 'Choose an availability file shared by a partner.'
          : 'This file is not a valid ShiftSnap backup.',
      );
    }
  }
  function auth(register: boolean) {
    run(async () => {
      if (!db) return;
      const args = { email: email.trim(), password: pass };
      const { data, error } = register
        ? await db.auth.signUp(args)
        : await db.auth.signInWithPassword(args);
      if (error) throw error;
      if (data.session) {
        login(data.session.user.id);
        pw('');
      } else throw Error('Sign in to continue.');
    });
  }
  function upload() {
    run(async () => {
      if (!db) return;
      const saved = new Date().toISOString();
      if (partner && !/^[a-f0-9-]{36}$/i.test(other.trim())) throw Error('Enter the full partner ID.');
      const { error } = partner
        ? await db
            .from('shift_shares')
            .upsert({ owner: id, recipient: other.trim(), availability: availabilityFor(data, day), saved })
        : await db.from('shift_backups').upsert({ owner: id, snapshot: data, saved });
      if (error) throw error;
      toast(partner ? 'Availability shared' : 'Backup saved on your computer');
    });
  }
  function download() {
    run(async () => {
      if (!db) return;
      const result = partner
        ? await db
            .from('shift_shares')
            .select('availability')
            .eq('recipient', id)
            .eq('owner', other.trim())
            .maybeSingle()
        : await db.from('shift_backups').select('snapshot').eq('owner', id).maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw Error('No saved data found for this ID.');
      receive('snapshot' in result.data ? result.data.snapshot : result.data.availability);
    });
  }
  if (pending)
    return (
      <>
        <Notice>
          Replace all shifts, history, pay and preferences with this backup? This replaces data stored on
          this device.
        </Notice>
        <Card>
          <T w={3}>{Object.keys(pending.shifts).length} scheduled days</T>
          <Muted>
            {pending.prefs.name || 'Personal backup'} · {pending.templates.length} templates
          </Muted>
          <Btn
            title="Confirm restore"
            on={() =>
              commit(
                { ...pending, prefs: { ...pending.prefs, alerts: false } },
                'Restored. Reminders are off.',
                true,
                true,
              )
            }
          />
          <Btn kind="plain" title="Cancel" on={() => stage(null)} />
        </Card>
      </>
    );
  return (
    <>
      {partner && <MonthNav day={day} on={(day) => set({ day })} />}
      <Notice tone="soft">
        {partner
          ? 'Share working hours for the selected month and the preceding day to account for overnight shifts. Notes, pickup times and pay stay private.'
          : 'Export a personal backup including your notes and pay. Keep the file private. Restoring a backup turns reminders off.'}
      </Notice>
      <Card>
        <Item
          icon={FileDown}
          title={partner ? 'Share my availability' : 'Export backup'}
          detail={partner ? monthTitle(day) : 'Save a JSON file'}
          on={() =>
            run(async () => {
              await sendFile(
                partner ? 'availability-' + day.slice(0, 7) + '.json' : 'shiftsnap-backup.json',
                JSON.stringify(partner ? availabilityFor(data, day) : data),
              );
            })
          }
        />
        {line}
        <Item
          icon={FileUp}
          title={partner ? 'Load partner schedule' : 'Restore from file'}
          detail="Choose a ShiftSnap file"
          on={() =>
            run(async () => {
              const f = await choose(true);
              if (f) receive(JSON.parse(await textOf(f)));
            })
          }
        />
      </Card>
      {partner && data.partner && (
        <>
          <Section
            title={'Free with ' + data.partner.name}
            action="Remove"
            on={() => commit({ ...data, partner: null }, 'Partner removed', false)}
          />
          <Muted>
            Overlapping time off between 06:00 and 22:00 on scheduled days. Excludes gaps under an hour.
            Commutes aren’t included.
          </Muted>
          <Card>
            {shared.length ? (
              shared.map(({ date, free }) => (
                <View key={date} style={spread}>
                  <T w={3} size={14}>
                    {dayTitle(date)}
                  </T>
                  <T color={c.green} size={14} w={2}>
                    {free.map(([a, b]) => time(a) + ' – ' + time(b)).join('\n')}
                  </T>
                </View>
              ))
            ) : (
              <Muted>No shared openings in this month. Check both rosters.</Muted>
            )}
          </Card>
        </>
      )}
      {db && (
        <Card>
          <Item
            icon={Users}
            title="Local Docker sync"
            detail="Optional · connected computer only"
            on={() => show(!sign)}
          />
          {sign && (
            <>
              <Muted>
                Uses the local ShiftSnap server through USB or localhost. Sign in each session. Transfers
                happen only on request.
              </Muted>
              {!id ? (
                <>
                  <Field label="Email" keyboardType="email-address" value={email} onChangeText={em} />
                  <Field label="Password" secureTextEntry value={pass} onChangeText={pw} />
                  <Btn title="Sign in" on={() => auth(false)} disabled={busy} />
                  <Btn
                    kind="soft"
                    title="Create local account"
                    disabled={busy || pass.length < 8 || !email.trim()}
                    on={() => auth(true)}
                  />
                </>
              ) : (
                <>
                  <Muted>
                    {email || 'Signed in'} · {id}
                  </Muted>
                  {partner && (
                    <>
                      <Btn
                        kind="plain"
                        icon={ClipboardCopy}
                        title="Copy my ID"
                        on={() =>
                          run(async () => {
                            await Clipboard.setStringAsync(id);
                            toast('ID copied');
                          })
                        }
                      />
                      <Field label="Partner ID" value={other} onChangeText={to} />
                      <Muted>
                        Sending replaces the previous share and recipient. Refresh to receive a newer copy.
                      </Muted>
                    </>
                  )}
                  <Btn
                    title={partner ? 'Send availability' : 'Back up to computer'}
                    on={upload}
                    disabled={busy}
                  />
                  <Btn
                    title={partner ? 'Refresh partner month' : 'Restore from computer'}
                    kind="soft"
                    on={download}
                    disabled={busy}
                  />
                  {partner && (
                    <Btn
                      title="Stop sharing"
                      kind="plain"
                      on={() =>
                        run(async () => {
                          const res = await db.from('shift_shares').delete().eq('owner', id);
                          if (res.error) throw res.error;
                          toast('Sharing stopped');
                        })
                      }
                    />
                  )}
                  <Btn
                    title="Sign out"
                    kind="plain"
                    on={() =>
                      run(async () => {
                        await db.auth.signOut({ scope: 'local' });
                        login('');
                        pw('');
                      })
                    }
                  />
                </>
              )}
            </>
          )}
        </Card>
      )}
      {busy && <Muted>Working…</Muted>}
      {!!error && <Notice tone="error">{error}</Notice>}
    </>
  );
}
