import { lessons } from './data/lessons';
import { practice } from './data/practice';
import { chapters } from './data/book';
import { sections } from './data/site';
import { papers } from './data/papers';
import { topics } from './data/topics';
import files from './data/files.json';
export function numberOf(s: string) {
  const m = s
    .normalize('NFKC')
    .trim()
    .match(/^(?:第\s*|ch(?:apter)?\.?\s*)?0*(\d+)\s*章?$/i);
  return m ? Number(m[1]) : null;
}
export const platform = (i: number) =>
  i === 12
    ? 'Protégé protege 本体 TTL'
    : files[i].length
      ? 'Jupyter Notebook ipynb'
      : '导读练习 Companion exercise';
export function matches(q: string, ...parts: string[]) {
  const key = parts.join(' ').toLowerCase();
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((w) => key.includes(w));
}
export function normalize(raw: string) {
  const v = raw.normalize('NFKC').trim();
  const zh = v.match(
    /^第?\s*(\d+)\s*章\s*第?\s*(\d+)\s*节(?:\s*第?\s*(\d+)\s*小节)?$/,
  );
  if (zh) return zh.slice(1).filter(Boolean).map(Number).join('.');
  if (/^\d+(?:\.\d+){1,2}$/.test(v)) return v.split('.').map(Number).join('.');
  return v
    .replace(/检索增强生成|retrieval[- ]augmented generation/gi, 'RAG')
    .replace(/知识图谱检索增强/g, 'GraphRAG');
}
export function find(raw: string, en: boolean) {
  const q = normalize(raw);
  const l = en ? 1 : 0,
    t = (zh: string, eng: string) => (en ? eng : zh);
  const items: { type: string; label: string; href: string; info: string }[] =
    [];
  const id = numberOf(q);
  const page =
    q.match(/^(?:p(?:age)?\.?\s*|第\s*)(\d+)\s*页?$/i)?.[1] ??
    q.match(/^(\d+)\s*页$/)?.[1] ??
    (id !== null && id > 19 ? String(id) : '');
  if (page) {
    const p = Number(page);
    const same = sections.filter((row) => row[2] === p);
    chapters.forEach((c, i) => {
      if (c[0] === p)
        items.push({
          type: t('章节', 'Chapter'),
          label: i + 1 + ' · ' + c[1 + l],
          href: '#ch' + (i + 1),
          info: 'P.' + p,
        });
    });
    const nearest = sections.filter((row) => row[2] < p).at(-1);
    const matches = same.length
      ? same
      : !items.length && nearest && p <= sections.at(-1)![2]
        ? [nearest]
        : [];
    for (const [k, title, start] of matches)
      items.push({
        type: t('纸书小节', 'Section'),
        label: k + ' ' + title,
        href: '#sec-' + k,
        info: (start === p ? '' : t('起始页 ', 'Starts ')) + 'P.' + start,
      });
    return items;
  }
  const add = (
    type: string,
    label: string,
    href: string,
    info = '',
    ...words: string[]
  ) => {
    if (matches(q, label, ...words)) items.push({ type, label, href, info });
  };
  chapters.forEach((c, i) => {
    const n = i + 1;
    if (id === n || (id === null && matches(q, ...c.slice(1).map(String))))
      items.push({
        type: t('章节', 'Chapter'),
        label: n + ' · ' + c[1 + l],
        href: '#ch' + n,
        info: 'P.' + c[0],
      });
  });
  if (!q.trim() || id !== null) return items;
  for (const [k, title, page] of sections) {
    const n = Number(k.split('.')[0]);
    if (/^\d+(\.\d+)+$/.test(q.trim()) && k !== q.trim()) continue;
    add(
      t('纸书小节', 'Section'),
      k + ' ' + title,
      '#sec-' + k,
      t('第 ' + n + ' 章', 'Ch. ' + n) + ' · P.' + page,
    );
  }
  files.forEach((paths, i) => {
    const file = paths.find((f) => matches(q, f));
    add(
      t('实验与文件', 'Lab'),
      i + 1 + ' · ' + (file?.split('/').pop() || chapters[i][1 + l]),
      'labs/#lab' + (i + 1),
      platform(i).split(' ')[0],
      platform(i),
      ...paths,
      ...chapters[i].slice(1, 3).map(String),
    );
  });
  topics.forEach((g, i) =>
    g.nodes.forEach((v, j) =>
      add(
        t('知识节点', 'Map'),
        g.title[l] + ' · ' + v[l],
        'map/#' + (i + 1) + '-' + (j + 1),
        '',
        ...g.title,
        v[0],
        v[1],
      ),
    ),
  );
  topics.forEach((g, i) =>
    add(
      t('论文', 'Paper'),
      g.name,
      'frontier/#paper' + (i + 1),
      g.paper,
      g.paper,
      ...g.headline,
    ),
  );
  papers.forEach(([id, title, , zh, eng]) =>
    add(t('论文', 'Paper'), title, 'frontier/#arxiv-' + id, id, id, zh, eng),
  );
  topics.forEach((g, i) =>
    add(t('开源项目', 'Repository'), g.repo, 'frontier/#repo' + (i + 1)),
  );
  lessons.forEach((lesson, i) => {
    const demo = practice[i];
    if (!matches(q, ...lesson, ...demo)) return;
    const example = matches(q, ...demo),
      lines = example ? demo : lesson;
    const extract =
      lines.find((v, j) => j % 2 === l && matches(q, v)) ||
      lines.find((v) => matches(q, v)) ||
      lines[l];
    const start = Math.max(
      0,
      extract.toLowerCase().indexOf(q.toLowerCase()) - 14,
    );
    items.push({
      type: example ? t('对照案例', 'Case') : t('导读与练习', 'Guide'),
      label:
        i + 1 + ' · ' + lesson[l] + ' · ' + extract.slice(start, start + 72),
      info: 'P.' + chapters[i][0],
      href: 'reader/' + (i + 1) + '/' + (example ? '#example' : '#guide'),
    });
  });
  if (matches(q, '勘误 纠错 errata corrections'))
    items.unshift({
      type: t('读者服务', 'Support'),
      label: t('勘误与资料更新', 'Corrections and resources'),
      info: '',
      href: '#errata',
    });
  return items;
}
export function highlight(s: string, q: string) {
  const start = s.toLowerCase().indexOf(q.trim().toLowerCase());
  const end = start + q.trim().length;
  return start < 0
    ? [s, '', '']
    : [s.slice(0, start), s.slice(start, end), s.slice(end)];
}
