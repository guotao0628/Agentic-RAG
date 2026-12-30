import { computed, ref, onMounted, onUnmounted } from 'vue';
import { tracks } from './data/book';
import { papers } from './data/papers';
import { topics } from './data/topics';
export const noteLimit = 1_000_000;
export const fileLimit = 32 * 1024 * 1024;
const prefix = 'agentic-rag:v2:';
const ids = Array.from({ length: 19 }, (_, i) => i + 1);
const paperIds: string[] = [
  ...topics.map((g) => g.paper),
  ...papers.map((p) => p[0]),
];
type Revision = { key: string; text: string };
const obj = (x: unknown) => typeof x === 'object' && !!x && !Array.isArray(x);
export function parseBackup(raw: string, recover = false) {
  if (new Blob([raw]).size > fileLimit) throw Error('size');
  const b = JSON.parse(raw);
  const list = (a: unknown) =>
    Array.isArray(a) && a.every((x) => ids.includes(x));
  const notes = (v: unknown) => {
    if (typeof v !== 'string') return false;
    if (v.length > noteLimit && !recover) throw Error('length');
    return true;
  };
  if (
    !obj(b) ||
    (b.version === 1 &&
      (b.variants !== undefined || b.watched !== undefined)) ||
    ![1, 2].includes(b.version) ||
    !list(b.read) ||
    !list(b.stars) ||
    !obj(b.notes) ||
    !Object.entries(b.notes).every(
      ([n, v]) => ids.map(String).includes(n) && notes(v),
    ) ||
    ![0, ...ids].includes(b.last) ||
    (b.version === 2 &&
      (!Array.isArray(b.watched) ||
        !b.watched.every((v: string) => paperIds.includes(v)) ||
        !obj(b.variants) ||
        !Object.entries(b.variants).every(
          ([k, v]) =>
            ids.map(String).includes(k) && Array.isArray(v) && v.every(notes),
        )))
  )
    throw Error('Invalid backup');
  // v0.9 could join two valid drafts into one overlong note.
  if (recover) {
    b.variants ??= {};
    for (const i of ids) {
      const entries = [
        ...new Set<string>(
          [b.notes[i], ...(b.variants[i] || [])].filter(
            (v) => typeof v === 'string',
          ),
        ),
      ];
      if (!entries.some((text) => text.length > noteLimit)) continue;
      const versions = entries.flatMap((text) => {
        if (text.length <= noteLimit) return [text];
        const parts = text.split('\n\n');
        if (
          parts.length !== 2 ||
          parts.some((t) => !t || t.length > noteLimit) ||
          parts[0] === parts[1]
        )
          throw Error('length');
        return parts;
      });
      b.notes[i] = versions[0];
      b.variants[i] = [...new Set(versions)];
    }
    b.watched ??= [];
    b.version = 2;
    if (new Blob([JSON.stringify(b)]).size > fileLimit) throw Error('size');
  }
  return b as {
    read: number[];
    stars: number[];
    last: number;
    notes: Record<number, string>;
    watched?: string[];
    variants?: Record<number, string[]>;
  };
}
export function useLibrary(chapter: number) {
  const values = ref<Record<string, string>>({}),
    pending = new Map<string, string | null>();
  const failed = ref(false),
    last = ref(0),
    size = ref(18),
    draft = ref(''),
    editing = ref(false);
  const resumeTrack = computed(() =>
    Number(values.value['track:' + last.value] ?? -1),
  );
  const dirty = ref(false),
    outdated = ref(false),
    exportError = ref(false);
  function pendingChanged() {
    dirty.value = pending.size > 0;
    failed.value = dirty.value || badLegacy;
  }
  let base = '',
    badLegacy = false;
  function load() {
    try {
      badLegacy = false;
      const next: Record<string, string> = {};
      // Legacy entries are retained, and only used where there is no v2 value.
      const legacy = (key: string, fallback: any) => {
        try {
          return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
        } catch {
          badLegacy = true;
          return fallback;
        }
      };
      const desk = legacy('rag-desk', {}),
        read0 = legacy('rag-read', []),
        watch0 = legacy('rag-watch', []);
      for (const i of ids) {
        if (read0?.includes?.(i)) next['read:' + i] = '1';
        if (desk?.stars?.includes?.(i)) next['star:' + i] = '1';
        if (typeof desk?.notes?.[i] === 'string')
          next['legacy:' + i] = desk.notes[i];
      }
      for (const id of paperIds)
        if (watch0?.includes?.(id)) next['watch:' + id] = '1';
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(prefix))
          next[k.slice(prefix.length)] = localStorage.getItem(k) ?? '';
      }
      for (const [k, v] of pending) {
        if (v === null) delete next[k];
        else next[k] = v;
      }
      values.value = next;
      const resume = Number(next.last ?? desk?.last),
        font = Number(next.size ?? desk?.size);
      last.value = ids.includes(resume) ? resume : 0;
      size.value = [16, 18, 20, 22, 24, 26].includes(font) ? font : 18;
      if (chapter) {
        const list = versions(chapter);
        if (!editing.value) adopt();
        else if (!list.some((r) => r.key === base && r.text === draft.value)) {
          if (list.some((r) => r.text === draft.value)) {
            base = list.find((r) => r.text === draft.value)!.key;
            outdated.value = false;
          } else outdated.value = true;
        }
      }
      pendingChanged();
    } catch {
      failed.value = true;
    }
  }
  function change(k: string, v: string | null) {
    if (v === null) delete values.value[k];
    else values.value[k] = v;
    pending.set(k, v);
    dirty.value = true;
    try {
      if (v === null) localStorage.removeItem(prefix + k);
      else localStorage.setItem(prefix + k, v);
      pending.delete(k);
      pendingChanged();
      return true;
    } catch {
      failed.value = true;
      return false;
    }
  }
  function retry() {
    // Pending entries stay exportable until a write succeeds.
    for (const [k, v] of pending) change(k, v);
    load();
  }
  const read = computed(() =>
    ids.filter((i) => values.value['read:' + i] === '1'),
  );
  const stars = computed(() =>
    ids.filter((i) => values.value['star:' + i] === '1'),
  );
  const watched = computed(() =>
    paperIds.filter((id) => values.value['watch:' + id] === '1'),
  );
  function flip(k: string) {
    change(k, values.value[k] === '1' ? '0' : '1');
  }
  function versions(n: number): Revision[] {
    const keys = Object.keys(values.value)
      .filter((k) => k.startsWith('note:' + n + ':'))
      .sort()
      .reverse();
    return keys.length
      ? keys.map((key) => ({ key, text: values.value[key] }))
      : [{ key: '', text: values.value['legacy:' + n] || '' }];
  }
  function adopt() {
    outdated.value = false;
    const v = versions(chapter)[0];
    draft.value = v.text;
    base = v.key;
  }
  const notes = computed(() =>
    Object.fromEntries(
      ids.map((i) => [i, versions(i)[0].text]).filter(([, v]) => v),
    ),
  );
  const conflicts = computed(() => ids.filter((i) => versions(i).length > 1));
  // A write retires only the exact revision that was edited. Concurrent children survive.
  function append(n: number, text: string, parents: string[]) {
    const key = 'note:' + n + ':' + Date.now() + '-' + crypto.randomUUID();
    const ok = change(key, text);
    for (const parent of parents)
      if (parent) {
        if (ok) change(parent, null);
        else if (pending.has(parent)) {
          pending.delete(parent);
          delete values.value[parent];
        }
      }
    return key;
  }
  function edit(text: string) {
    if (text.length > noteLimit) return;
    outdated.value = false;
    editing.value = true;
    draft.value = text;
    base = append(chapter, text, [base]);
  }
  function resolve(text: string) {
    if (text.length > noteLimit) return;
    outdated.value = false;
    const old = versions(chapter).map((v) => v.key);
    base = append(chapter, text, old);
    draft.value = text;
    editing.value = true;
  }
  function backup() {
    return {
      version: 2,
      read: read.value,
      stars: stars.value,
      watched: watched.value,
      notes: Object.fromEntries(
        ids
          .filter((i) => versions(i)[0].key || versions(i)[0].text)
          .map((i) => [i, versions(i)[0].text]),
      ),
      last: last.value,
      variants: Object.fromEntries(
        conflicts.value.map((n) => [n, versions(n).map((v) => v.text)]),
      ),
    };
  }
  function download() {
    const data = backup();
    if (outdated.value) {
      const texts = new Set([
        ...versions(chapter).map((v) => v.text),
        draft.value,
      ]);
      data.variants[chapter] = Array.from(texts);
    }
    let raw = JSON.stringify(data);
    exportError.value = false;
    try {
      parseBackup(raw);
    } catch {
      try {
        raw = JSON.stringify(parseBackup(raw, true));
        parseBackup(raw);
      } catch {
        exportError.value = true;
        return;
      }
    }
    const url = URL.createObjectURL(
      new Blob([raw], {
        type: 'application/json',
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agentic-rag-reading.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function merge(b: ReturnType<typeof parseBackup>) {
    load();
    for (const i of b.read) change('read:' + i, '1');
    for (const i of b.stars) change('star:' + i, '1');
    for (const id of b.watched || []) change('watch:' + id, '1');
    for (const i of ids) {
      const incoming = new Set(
        [b.notes[i], ...(b.variants?.[i] ?? [])].filter(
          (x): x is string => typeof x === 'string',
        ),
      );
      if (!incoming.size) continue;
      const existing = versions(i);
      const empty =
        existing.length === 1 && !existing[0].key && !existing[0].text;
      if (!empty && !existing[0].key) append(i, existing[0].text, []);
      for (const v of incoming)
        if (empty || !existing.some((r) => r.text === v)) append(i, v, []);
    }
    if (!last.value && b.last) {
      change('last', String(b.last));
      last.value = b.last;
    }
  }
  const leave = ref<HTMLDialogElement>();
  let destination = '',
    confirmed = false;
  function protect(href: string) {
    if (!dirty.value && !outdated.value) return false;
    const target = new URL(href, location.href);
    if (
      target.pathname === location.pathname &&
      target.search === location.search &&
      target.origin === location.origin &&
      target.hash
    )
      return false;
    destination = target.href;
    leave.value?.showModal();
    return true;
  }
  function checkLink(e: MouseEvent) {
    if (
      e.defaultPrevented ||
      e.ctrlKey ||
      e.shiftKey ||
      e.metaKey ||
      e.altKey ||
      e.button !== 0
    )
      return;
    const a = e.target instanceof Element ? e.target.closest('a') : null;
    if (
      !a ||
      a.target === '_blank' ||
      a.hasAttribute('download') ||
      !/^https?:$/.test(a.protocol)
    )
      return;
    if (protect(a.href)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  function unload(e: BeforeUnloadEvent) {
    if (!confirmed && (dirty.value || outdated.value)) {
      e.preventDefault();
    }
  }
  function proceed(discard: boolean) {
    if (!discard) {
      retry();
      if (dirty.value || outdated.value) return;
    }
    leave.value?.close();
    confirmed = true;
    location.assign(destination);
    setTimeout(() => {
      confirmed = false;
    }, 500);
  }
  function sync(e: StorageEvent) {
    if (!e.key || e.key.startsWith(prefix)) load();
  }
  onMounted(() => {
    load();
    if (chapter) {
      const track = new URLSearchParams(location.search).get('track');
      const from = Number(new URLSearchParams(location.search).get('from'));
      const active =
        track && /^[012]$/.test(track) ? tracks[Number(track)][4] : [];
      if (!active.some((i) => i === from) || from === chapter) {
        change(
          'track:' + chapter,
          active.some((i) => i === chapter) ? String(track) : '-1',
        );
        last.value = chapter;
        change('last', String(chapter));
      }
    }
    document.addEventListener('click', checkLink, true);
    window.addEventListener('beforeunload', unload);
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', load);
  });
  onUnmounted(() => {
    document.removeEventListener('click', checkLink, true);
    window.removeEventListener('beforeunload', unload);
    window.removeEventListener('storage', sync);
    window.removeEventListener('pageshow', load);
  });
  return {
    resumeTrack,
    leave,
    dirty,
    protect,
    proceed,
    outdated,
    exportError,
    read,
    stars,
    watched,
    notes,
    last,
    size,
    failed,
    conflicts,
    draft,
    editing,
    flip,
    edit,
    resolve,
    versions,
    merge,
    download,
    retry,
    change,
    adopt,
  };
}
export type Library = ReturnType<typeof useLibrary>;
