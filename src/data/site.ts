import { chapters } from './book';
import toc from './toc.json';
export const sections = toc as [string, string, number][];
export const rows = (n: number) =>
  sections.filter(([k]) => k.startsWith(n + '.'));
export const codeRoot =
  'https://github.com/PacktPublishing/Unlocking-Data-with-Generative-AI-and-RAG-Second-Edition';
export const chapterDir = (n: number) =>
  codeRoot +
  '/tree/38f6c4a30f4bf87e38ca2ed636f12f3f843e103b/CHAPTER_' +
  String(n).padStart(2, '0');
export const hasFiles = (n: number) => ![1, 16].includes(n);
export const routes = [
  '',
  'map',
  'labs',
  'reader',
  'frontier',
  ...chapters.map((_, i) => 'reader/' + (i + 1)),
];
export const root = 'https://guotao0628.github.io/Agentic-RAG/';
export const pages = routes.flatMap((path) => [
  path,
  'en' + (path ? '/' + path : ''),
]);
export const labels: Record<string, string[]> = {
  map: ['知识地图', 'Knowledge map'],
  reader: ['我的阅读', 'Reading desk'],
  labs: ['实验中心', 'Lab guide'],
  frontier: ['前沿专栏', 'Research'],
};
