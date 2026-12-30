<script setup lang="ts">
import { watch, computed, ref, onMounted, onUnmounted, nextTick } from 'vue';
import { chapters, tracks } from '../data/book';
import Icon from './Icon.vue';
import Atlas from './Atlas.vue';
import Labs from './Labs.vue';
import Reader from './Reader.vue';
import Frontier from './Frontier.vue';
import Outline from './Outline.vue';
import { find, highlight } from '../search';
import { useLibrary } from '../library';
import { labels } from '../data/site';
import { version } from '../../package.json';
const { en, base, page, n } = defineProps<{
  en: boolean;
  base: string;
  page: string;
  n: number;
}>();
const home = base + (en ? 'en/' : '');
const alternate =
  base + (en ? '' : 'en/') + (page ? page + '/' : '') + (n ? n + '/' : '');
const l = en ? 1 : 0;
const intros: Record<string, string[]> = {
  map: [
    '选择主题和节点，沿箭头查看数据流向，打开相关导读和实验。',
    'Select a topic and a node to explore data flow and related chapters.',
  ],
  reader: [
    '19 篇原创导读与练习，配合纸书阅读。',
    '19 original reading guides and exercises to accompany the printed book.',
  ],
  labs: [
    '按章查找 27 个 Notebook、金融本体与两项导读练习。',
    'Find 27 notebooks, a financial ontology and two companion exercises by chapter.',
  ],
  frontier: [
    '从书中的工程问题出发，追踪论文与开源实现。关注记录保存在当前浏览器。',
    'Follow papers and open-source work by topic. Your watchlist stays in this browser.',
  ],
};
const from = computed(() => {
  const i = Number(new URLSearchParams(suffix.value.split('#')[0]).get('from'));
  return tracks[track.value]?.[4].some((k) => k === i) ? i : 0;
});
const travel = computed(
  () =>
    route.value +
    (from.value
      ? '&from=' + from.value
      : page === 'reader' && n && tracks[track.value]?.[4].some((k) => k === n)
        ? '&from=' + n
        : ''),
);
const resume = computed(() =>
  last.value && tracks[resumeTrack.value]?.[4].some((k) => k === last.value)
    ? '?track=' + resumeTrack.value
    : '',
);
function link(id: string) {
  return labels[id]
    ? home + id + '/' + travel.value
    : (page ? home : '') + '#' + id;
}
const t = (a: string, b: string) => (en ? b : a);
const nav = [
  ['home', '首页', 'Home'],
  ['contents', '图书目录', 'Chapters'],
  ['map', '知识地图', 'Map'],
  ['labs', '实验中心', 'Labs'],
  ['reader', '我的阅读', 'Reader'],
  ['frontier', '前沿专栏', 'Research'],
  ['about', '关于本书', 'About'],
];
const features = [
  [
    '知识检索',
    'Retrieval',
    '向量搜索、混合检索与知识图谱',
    'Vector search, hybrid retrieval and graphs',
    7,
  ],
  [
    '智能体规划与推理',
    'Planning & reasoning',
    '任务分解、工具调用与多步决策',
    'Task decomposition, tools and decisions',
    12,
  ],
  [
    '基于证据生成',
    'Grounded generation',
    '上下文增强、回答评估与记忆更新',
    'Context, evaluation and memory updates',
    9,
  ],
] as const;
const faq = [
  [
    '需要哪些编程基础？',
    'What background do I need?',
    '建议先熟悉 Python、机器学习基本概念和 API 调用。第 2 章用一个完整实验串起 RAG 的各个步骤。',
    'Basic Python, machine learning and API experience are helpful. Chapter 2 walks through an end-to-end pipeline.',
  ],
  [
    '实验需要哪些环境？',
    'Which tools do the labs use?',
    'Windows、macOS 和 Linux 均可使用。请准备 Python 3、Jupyter Notebook 和 LangChain。部分实验还使用 Neo4j 或 Protégé。',
    'Use Python 3, Jupyter Notebook and LangChain on Windows, macOS or Linux. Some labs use Neo4j or Protégé.',
  ],
  [
    '所有示例都能离线运行吗？',
    'Can I run all examples offline?',
    '部分示例需要 OpenAI、Tavily 或 Together AI 的 API 密钥。相关服务可能收费，请先查看对应章节的配置说明。',
    'Some examples require API keys for OpenAI, Tavily or Together AI. Check each chapter for setup and possible service charges.',
  ],
];
const active = ref(page || 'home'),
  menu = ref(false),
  dark = ref(false),
  query = ref(''),
  track = ref(-1),
  opened = ref(0);
const library = useLibrary(n);
const { read, failed, dirty, leave, exportError, last, resumeTrack } = library;
const suffix = ref(''),
  zoom = ref(false);
const route = computed(() => (track.value < 0 ? '' : '?track=' + track.value));
const modal = ref<HTMLDialogElement>(),
  input = ref<HTMLInputElement>(),
  cover = ref<HTMLDialogElement>();
const list = chapters.map(([page, zh, eng, cn, desc], i) => ({
  n: i + 1,
  page,
  title: t(zh, eng),
  desc: t(cn, desc),
}));
const visible = computed(() =>
  track.value < 0 ? list : tracks[track.value][4].map((n) => list[n - 1]),
);
const group = ref('');
const every = computed(() => find(query.value, en));
const groups = computed(() =>
  Array.from(new Set(every.value.map((x) => x.type))),
);
const results = computed(() =>
  every.value.filter((x) => !group.value || x.type === group.value),
);
watch(query, () => {
  group.value = '';
  modal.value?.querySelector('.results')?.scrollTo(0, 0);
});

function toggle(id: number) {
  library.flip('read:' + id);
}
function enlarge() {
  zoom.value = true;
  cover.value?.showModal();
}
function theme() {
  dark.value = !dark.value;
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light';
  try {
    localStorage.setItem('rag-theme', document.documentElement.dataset.theme);
  } catch {}
}
function search() {
  menu.value = false;
  query.value = '';
  modal.value?.showModal();
  input.value?.focus();
}
function keys(e: KeyboardEvent) {
  if (e.key === 'Escape') menu.value = false;
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === 'k' &&
    !cover.value?.open
  ) {
    e.preventDefault();
    search();
  }
}
function follow(href: string) {
  modal.value?.close();
  if (href === '#errata') {
    if (!library.protect(home + href)) location.assign(home + href);
    return;
  }
  if (travel.value && /^(reader|map|labs)\//.test(href))
    href = href.replace('#', travel.value + '#');
  if (page || !href.startsWith('#')) {
    const dest = new URL(home + href, location.href);
    if (library.protect(dest.href)) return;
    if (page && dest.pathname === location.pathname && page !== 'map') {
      window.dispatchEvent(new Event('reset-filters'));
      nextTick(() => {
        location.assign(dest.href);
        document.getElementById(dest.hash.slice(1))?.scrollIntoView();
      });
    } else location.assign(dest.href);
    return;
  }
  history.pushState(null, '', home + href);
  sync();
}
function select(id: number) {
  follow('#ch' + id);
}
async function sync() {
  suffix.value = location.search + location.hash;
  const path = new URLSearchParams(location.search).get('track');
  track.value = path && /^[012]$/.test(path) ? Number(path) : -1;
  if (page) return;
  const anchor = location.hash.slice(1);
  const match = anchor.match(/^(?:ch|sec-)([0-9]+)/);
  if (match) {
    const id = Number(match[1]);
    if (!visible.value.some((c) => c.n === id)) track.value = -1;
    opened.value = id;
  } else if (anchor === 'contents')
    opened.value = track.value < 0 ? 0 : tracks[track.value][4][0];
  else return;
  await nextTick();
  const row = document.getElementById(anchor);
  if (row?.matches('li')) row.focus({ preventScroll: true });
  else row?.querySelector('button')?.focus({ preventScroll: true });
  row?.scrollIntoView({
    block: anchor.startsWith('sec-') ? 'center' : 'start',
    behavior: 'instant',
  });
}
function scroll() {
  if (page) return;
  active.value =
    nav
      .filter(
        ([id]) =>
          (document.getElementById(id)?.getBoundingClientRect().top ?? 999) <
          155,
      )
      .at(-1)?.[0] || 'home';
  if (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 2
  )
    active.value = 'about';
}
onMounted(() => {
  dark.value = document.documentElement.dataset.theme === 'dark';
  window.addEventListener('keydown', keys);
  window.addEventListener('scroll', scroll);
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
  scroll();
});
onUnmounted(() => {
  window.removeEventListener('keydown', keys);
  window.removeEventListener('scroll', scroll);
  window.removeEventListener('popstate', sync);
  window.removeEventListener('hashchange', sync);
});
function chooseTrack(j: number) {
  history.pushState(
    null,
    '',
    home + (j < 0 ? '' : '?track=' + j) + '#contents',
  );
  sync();
}
</script>
<template>
  <div id="top"></div>
  <a class="skip" href="#main">{{ t('跳到正文', 'Skip to content') }}</a>
  <dialog class="leave" ref="leave" aria-labelledby="leave-title">
    <h2 id="leave-title">
      {{ t('离开前请核对记录', 'Review before leaving') }}
    </h2>
    <p>
      {{
        t(
          '本页有待保存或尚未核对的记录。直接离开可能丢失草稿。导出的 JSON 含明文笔记。',
          'Unsaved or conflicting drafts may be lost. A JSON backup contains plain text.',
        )
      }}
    </p>
    <p v-if="exportError" role="alert">
      {{
        t(
          '备份超出限制，请返回并分段复制笔记。',
          'Backup too large. Stay and copy your notes in parts.',
        )
      }}
    </p>
    <div class="connections">
      <button autofocus class="btn" @click="leave?.close()">
        {{ t('留在本页', 'Stay') }}
      </button>
      <button
        v-if="dirty"
        class="btn primary retry-leave"
        @click="library.proceed(false)"
      >
        {{ t('重试保存并离开', 'Retry and leave') }}
      </button>
      <button class="btn" @click="library.download">
        {{ t('导出备份', 'Export') }}
      </button>
      <button class="btn discard" @click="library.proceed(true)">
        {{ t('确认放弃并离开', 'Discard and leave') }}
      </button>
    </div>
  </dialog>
  <p v-if="exportError" role="alert" class="failure">
    {{
      t(
        '导出超出备份限制，请分段复制笔记后再整理。',
        'Backup too large. Copy notes separately before editing.',
      )
    }}
  </p>
  <div class="failure" role="alert" v-if="failed">
    {{
      t(
        '本地读写异常，部分记录可能未保存。请先导出备份。',
        'Storage error. Changes may be unsaved. Export a copy.',
      )
    }}
    <button @click="library.retry">{{ t('重试', 'Retry') }}</button>
    <button @click="library.download">{{ t('导出', 'Export') }}</button>
  </div>
  <header>
    <div class="wrap bar">
      <a class="brand" :href="home" @click="menu = false"
        ><img :src="base + 'mark.svg'" width="36" alt="" />Agentic RAG</a
      >
      <nav :class="{ open: menu }">
        <a
          v-for="[id, cn, eng] in nav"
          :key="id"
          :href="link(id)"
          :class="{ active: active === id }"
          @click="menu = false"
          >{{ t(cn, eng) }}</a
        >
      </nav>
      <div class="tools">
        <button :aria-label="t('全站搜索', 'Search')" @click="search">
          <Icon name="search" />
        </button>
        <a :href="alternate + suffix"
          ><Icon name="globe" />{{ t('EN', '中文') }}</a
        >
        <button :aria-label="t('切换明暗主题', 'Toggle theme')" @click="theme">
          <Icon :name="dark ? 'sun' : 'moon'" />
        </button>
        <button
          class="hamb"
          :aria-expanded="menu"
          :aria-label="t('菜单', 'Menu')"
          @click="menu = !menu"
        >
          <Icon :name="menu ? 'close' : 'menu'" />
        </button>
      </div>
    </div>
  </header>
  <main id="main" tabindex="-1" v-if="page" class="learning">
    <div class="banner">
      <div class="wrap">
        <div class="crumb">
          <a :href="home">{{ t('首页', 'Home') }}</a> /
          <a :href="home + page + '/'">{{ labels[page][l] }}</a><span v-if="n">
            / {{ n }}</span
          >
        </div>
        <h1>{{ n ? chapters[n - 1][1 + l] : labels[page][l] }}</h1>
        <p>
          {{
            n
              ? t(
                  '章节导读 · 配合纸书使用',
                  'Chapter guide · Read alongside the book',
                )
              : intros[page][l]
          }}
        </p>
      </div>
    </div>
    <div class="wrap workspace">
      <div class="return-trip" v-if="from && from !== n">
        <a :href="home + 'reader/' + from + '/' + route"
          >← {{ t('回到原路线', 'Return to path') }} · {{ tracks[track][l] }} /
          {{ from }}</a
        >
        <a
          :href="
            home +
            page +
            '/' +
            (n ? n + '/' : '') +
            suffix.slice(
              suffix.includes('#') ? suffix.indexOf('#') : suffix.length,
            )
          "
          >{{ t('退出路线', 'Leave path') }}</a
        >
      </div>
      <Atlas :travel="travel" v-if="page === 'map'" :home="home" :en="en" />
      <Labs
        :travel="travel"
        :base="base"
        v-if="page === 'labs'"
        :home="home"
        :en="en"
      />
      <Frontier
        :library="library"
        v-if="page === 'frontier'"
        :home="home"
        :en="en"
      />
      <Reader
        v-if="page === 'reader'"
        :n="n"
        :home="home"
        :en="en"
        :read="read"
        :library="library"
        :track="track"
        @toggle="toggle"
      />
    </div>
  </main>
  <main id="main" tabindex="-1" v-else>
    <section id="home" class="hero">
      <div class="wrap grid">
        <div class="intro">
          <div class="pub">
            <i />{{ t('清华大学出版社', 'Tsinghua University Press') }}<em />{{
              t('2027 年 1 月出版', 'January 2027 · Chinese edition')
            }}
          </div>
          <h1>
            Agentic <span>RAG</span><br /><strong>{{
              t('与智能体开发', '& AI Agent Development')
            }}</strong
            ><small>{{ t('第 2 版', '2nd Ed.') }}</small>
          </h1>
          <p>
            {{
              t(
                '从检索增强生成到智能体记忆，跟随 Python 实验学习知识图谱、语义缓存与多步推理，让智能体依据证据回答问题。',
                'Build AI agents that retrieve evidence, plan actions and remember. Explore knowledge graphs, semantic caching and multi-step reasoning.',
              )
            }}
          </p>
          <div class="author">
            {{ t('［美］基思·伯恩（Keith Bourne） 著', 'Keith Bourne') }}<b />{{
              t('郭涛  译', 'Translated by Guo Tao')
            }}
          </div>
          <div class="actions">
            <a
              class="btn primary start"
              :href="
                home +
                'reader/' +
                (last || 2) +
                '/' +
                (last ? resume : '?track=0')
              "
              ><Icon name="book" />{{
                last
                  ? t('继续阅读 · ', 'Resume · ') + last
                  : t('从第 2 章开始', 'Start with Ch. 2')
              }}</a
            ><a class="btn" href="#resources"
              ><Icon name="code" />{{ t('配套代码', 'Get code') }}</a
            >
            <a class="btn buy" href="#buy"
              >{{ t('购书信息', 'Find book') }} ↗</a
            >
          </div>
          <div class="quick">
            <a href="#contents">{{ t('浏览目录', 'Chapters') }}</a> ·
            <a :href="home + 'map/'">{{ t('6 张知识地图', '6 maps') }}</a> ·
            <a href="#paths">{{ t('3 条阅读路线', '3 paths') }}</a> ·
            <a :href="home + 'labs/'">{{
              t('27 个 Notebook', '27 notebooks')
            }}</a>
          </div>
        </div>
        <div class="art">
          <div class="orbit"><i /><i /><i /></div>
          <div class="orbit second"><i /><i /></div>
          <button
            class="book"
            @click="enlarge()"
            :aria-label="t('查看封面大图', 'Enlarge cover')"
          >
            <span class="spine"
              ><strong>Agentic RAG</strong>与智能体开发 <small>第2版</small
              ><b>清华大学出版社</b></span
            >
            <img
              :src="base + 'cover-400.webp'"
              :srcset="
                base + 'cover-400.webp 400w, ' + base + 'cover-800.webp 800w'
              "
              sizes="(max-width: 600px) 230px, 360px"
              alt="Agentic RAG 与智能体开发（第2版）"
              fetchpriority="high"
            />
          </button>
        </div>
      </div>
    </section>
    <div class="wrap features">
      <a
        v-for="([cn, eng, d, e, n], j) in features"
        :key="n"
        :href="'#ch' + n"
        @click.prevent="select(n)"
      >
        <svg
          viewBox="0 0 76 76"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linejoin="round"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <g v-if="j === 0">
            <path d="M8 17h36v46H8z" fill="#dbe6ff" />
            <path d="M15 10h36v46H15z" fill="var(--bg)" />
            <path d="M23 20h19M23 28h14M23 36h6M23 44h5" />
            <circle cx="48" cy="44" r="14" fill="var(--bg)" />
            <path d="m58 54 10 11" stroke-width="5" />
            <path d="m41 45 5 4 8-10" stroke="#ff6418" stroke-width="3" />
          </g>
          <g v-if="j === 1">
            <path
              d="m38 9 25 15v28L38 67 12 52V24Z M38 9v29L12 52M38 38l25 14M12 24l26 14 25-14M38 38v29"
            />
            <circle
              v-for="([x, y], k) in [
                [38, 9],
                [63, 24],
                [63, 52],
                [38, 67],
                [12, 52],
                [12, 24],
                [38, 38],
              ]"
              :key="k"
              :cx="x"
              :cy="y"
              :r="k === 6 ? 8 : 5"
              :fill="k === 6 ? '#ff6418' : 'var(--bg)'"
              :stroke="k === 6 ? '#ff6418' : 'currentColor'"
            />
          </g>
          <g v-if="j === 2">
            <path d="M26 24H67V57H58V67L46 57H26Z" fill="#dbe6ff" />
            <path d="M7 11H55V46H27L16 56V46H7Z" fill="var(--bg)" />
            <path d="M17 22h26M17 30h17" />
            <circle cx="54" cy="48" r="14" fill="#ff6418" stroke="none" />
            <path d="m47 48 5 5 9-10" stroke="white" stroke-width="3" />
          </g>
        </svg>
        <div>
          <h3>{{ t(cn, eng) }}</h3>
          <p>{{ t(d, e) }}</p>
        </div></a
      >
    </div>
    <section id="contents" class="band">
      <div class="wrap">
        <div class="row">
          <h2>{{ t('图书目录', 'Chapters') }}</h2>
          <button class="btn" @click="search">
            <Icon name="search" />{{ t('全站搜索', 'Search site') }}
            <kbd>Ctrl K</kbd>
          </button>
        </div>
        <div class="row progress">
          {{ t('阅读进度', 'Read') }} {{ read.length }} / 19
          <progress max="19" :value="read.length"></progress
          ><span v-if="!failed">{{
            t('保存在当前浏览器', 'Saved in this browser')
          }}</span>
        </div>
        <div class="filters">
          <button
            :class="{ on: track === -1 }"
            :aria-pressed="track === -1"
            @click="chooseTrack(-1)"
          >
            {{ t('全部章节', 'All chapters') }}</button><button
            v-for="(r, j) in tracks"
            :key="j"
            :class="{ on: track === j }"
            :aria-pressed="track === j"
            @click="chooseTrack(j)"
          >
            {{ t(r[0], r[1]) }}
          </button>
        </div>
        <p class="path-info" v-if="track >= 0">
          {{ tracks[track][l] }} ·
          {{ visible.filter((c) => read.includes(c.n)).length }} /
          {{ visible.length }} ·
          <a
            :href="
              home +
              'reader/' +
              (visible.find((c) => !read.includes(c.n)) || visible[0]).n +
              '/' +
              route
            "
            >{{ t('按路线继续', 'Continue path') }} →</a
          >
        </p>
        <a class="fallback-index" href="#static-contents"
          >{{ t('展开完整目录与导读', 'Open the full chapter index') }} ↓</a
        >
        <div class="toc">
          <article v-for="c in visible" :key="c.n" :id="'ch' + c.n">
            <button
              class="entry"
              :aria-expanded="opened === c.n"
              @click="opened = opened === c.n ? 0 : c.n"
            >
              <b>{{ String(c.n).padStart(2, '0') }}</b><span>{{ c.title }}</span
              ><Icon v-if="read.includes(c.n)" name="check" /><small
                >P. {{ c.page }}</small
              ><Icon name="down" />
            </button>
            <div v-if="opened === c.n" class="detail">
              <p>{{ c.desc }}</p>
              <div class="connections">
                <a :href="home + 'reader/' + c.n + '/' + route"
                  >{{ t('在线导读', 'Read guide') }} →</a
                ><a
                  :href="
                    home +
                    'labs/' +
                    route +
                    (route ? '&from=' + c.n : '') +
                    '#lab' +
                    c.n
                  "
                  >{{ t('章节实验', 'Experiment') }} ↗</a
                >
              </div>

              <button @click="toggle(c.n)">
                {{
                  read.includes(c.n)
                    ? t('取消已读', 'Mark unread')
                    : t('标记为已读', 'Mark as read')
                }}
              </button>
              <Outline :current="suffix.split('#')[1]" :n="c.n" />
            </div>
          </article>
        </div>
      </div>
    </section>
    <section id="paths" class="wrap band">
      <h2>{{ t('阅读路线', 'Reading paths') }}</h2>
      <div class="routes">
        <a
          v-for="(r, j) in tracks"
          :key="j"
          :href="'?track=' + j + '#contents'"
          @click.prevent="chooseTrack(j)"
          ><small
            >0{{ j + 1 }} / {{ r[4].length }} {{ t('章', 'chapters') }}</small
          >
          <h3>{{ t(r[0], r[1]) }}</h3>
          <p>{{ t(r[2], r[3]) }}</p>
          <strong
            >{{ t('按路线阅读', 'Follow path') }} <Icon name="arrow" /></strong
        ></a>
      </div>
    </section>
    <section id="resources" class="band">
      <div class="wrap pair">
        <div>
          <h2>{{ t('配套资源', 'Resources') }}</h2>
          <p>
            {{
              t(
                '扫描书中二维码，或点击下方链接访问示例代码。',
                'Scan the printed QR code or open the companion code link.',
              )
            }}
          </p>
          <div class="actions">
            <a
              class="btn primary"
              href="https://www.wqyunpan.com/preview.html?id=595564"
              target="_blank"
              rel="noopener"
              >{{ t('获取示例代码', 'Companion code') }}<Icon name="up" /></a
            ><img loading="lazy" :src="base + 'code.png'" width="94" alt="QR" />
          </div>
        </div>
        <div>
          <details v-for="q in faq" :key="q[0]">
            <summary>{{ t(q[0], q[1]) }}</summary>
            <p>{{ t(q[2], q[3]) }}</p>
          </details>
        </div>
      </div>
    </section>
    <section class="wrap profiles" id="buy">
      <div class="row">
        <h2>{{ t('购书信息', 'Find the book') }}</h2>
        <span>ISBN 978-7-302-73292-1</span>
      </div>
      <p>
        {{
          t(
            '按 ISBN 检索中文版，预售与库存以平台页面为准。',
            'Search for the Chinese edition by ISBN. Check listings for availability.',
          )
        }}
      </p>
      <div class="connections">
        <a
          v-for="[name, url] in [
            [
              t('京东', 'JD'),
              'https://search.jd.com/Search?keyword=9787302732921',
            ],
            [
              t('淘宝', 'Taobao'),
              'https://s.taobao.com/search?q=9787302732921',
            ],
            [
              t('当当', 'Dangdang'),
              'https://search.dangdang.com/?key=9787302732921',
            ],
          ]"
          :key="url"
          :href="url"
          target="_blank"
          rel="noopener"
          >{{ name }} · {{ t('检索', 'Search') }} ↗</a
        >
      </div>
    </section>
    <section class="wrap updates" id="errata">
      <h2>{{ t('勘误与资料更新', 'Corrections and resources') }}</h2>
      <p>
        {{
          t(
            '在各章导读底部打开“本章勘误与反馈”，核对页码后将建议发送给维护者郭涛。请勿填写密钥或私人记录。',
            'Open the correction form in any chapter and check the printed page before emailing Guo Tao. Omit keys and personal data.',
          )
        }}
      </p>
      <div class="connections">
        <a :href="home + 'reader/'">{{ t('选择章节', 'Choose chapter') }} →</a
        ><a :href="home + 'labs/'"
          >{{ t('核对实验资料', 'Check resources') }} →</a
        >
      </div>
      <p>
        {{
          t(
            '第 2 版 · 暂无已发布勘误。确认后将按日期、章节、页码及修订内容列出。',
            'Second edition · No corrections published here yet. Confirmed changes will list date, chapter, page and correction.',
          )
        }}
      </p>
    </section>
    <section id="about" class="wrap band pair">
      <div>
        <h2>{{ t('关于本书', 'About the book') }}</h2>
        <p>
          {{
            t(
              '本书以 Python 实验串联 19 章内容。读者将从文档问答出发，学习设计检索工具、构建图谱，最终在投资顾问案例中集成多种记忆。',
              'Across 19 chapters, Python labs lead from document Q&A through retrieval tools and graphs to an investment advisor with integrated memory.',
            )
          }}
        </p>
        <p>
          {{ t('原书名', 'Original title') }} · Unlocking Data with Generative
          AI and RAG, Second Edition
        </p>
      </div>
      <dl>
        <template
          v-for="[k, v] in [
            [t('作者', 'Author'), 'Keith Bourne'],
            [t('译者', 'Translator'), t('郭涛', 'Guo Tao')],
            [
              t('出版社', 'Publisher'),
              t('清华大学出版社', 'Tsinghua University Press'),
            ],
            [t('出版时间', 'Publication'), t('2027 年 1 月', 'January 2027')],
            ['ISBN', '978-7-302-73292-1'],
            [t('定价', 'List price'), '¥128.00'],
          ]"
          :key="k"
          ><dt>{{ k }}</dt>
          <dd>{{ v }}</dd></template
        >
      </dl>
    </section>
    <section class="wrap pair bios">
      <div>
        <small>{{ t('作者', 'Author') }}</small>
        <h3>{{ t('基思·伯恩', 'Keith Bourne') }}</h3>
        <p>
          {{
            t(
              '基思·伯恩是智能体工程师、Memriq AI 创始人，拥有十余年机器学习与人工智能系统开发经验，关注检索增强生成、智能体架构和记忆系统。',
              'Keith Bourne is an agent engineer and founder of Memriq AI. His work spans production machine learning systems, RAG, agent architectures and memory.',
            )
          }}
        </p>
      </div>
      <div>
        <small>{{ t('译者', 'Translator') }}</small>
        <h3>{{ t('郭涛', 'Guo Tao') }}</h3>
        <p>
          {{
            t(
              '郭涛从事计算数学、人工智能、现代软件工程与数智农业等领域的研究，出版译著和著作 40 余部，作品包括《大模型设计模式》和《Agentic AI 智能体应用开发（第2版）》。',
              'Guo Tao researches computational mathematics, AI, software engineering and digital agriculture. His publications include more than 40 authored and translated books.',
            )
          }}
        </p>
      </div>
    </section>
  </main>
  <footer>
    <div class="wrap row">
      <span
        >Agentic RAG · v{{ version }} ·
        {{ t('第 2 版', 'Second Edition') }}</span
      >
      <div class="contact">
        <span>{{ t('维护者：郭涛', 'Maintainer · Guo Tao') }}</span>
        <span
          >{{ t('联系人：', 'Contact · ')
          }}<a href="mailto:guotao3s@163.com">guotao3s@163.com</a></span
        >
      </div>
      <a href="#top">{{ t('返回顶部', 'Back to top') }} ↑</a>
    </div>
  </footer>
  <dialog
    :aria-label="t('全站搜索', 'Site search')"
    ref="modal"
    @click.self="modal?.close()"
  >
    <div class="search">
      <div class="row">
        <Icon name="search" /><input
          ref="input"
          :aria-label="t('搜索', 'Search')"
          v-model="query"
          :placeholder="
            t(
              '章号、P.130、术语、案例、论文',
              'Chapter, p.130, topic, case or paper',
            )
          "
          @keydown.enter.prevent="results.length && follow(results[0].href)"
        /><button @click="modal?.close()" aria-label="Close">
          <Icon name="close" />
        </button>
      </div>
      <div class="kinds" v-if="groups.length > 1">
        <button :aria-pressed="!group" @click="group = ''">
          {{ t('全部', 'All') }} {{ every.length }}
        </button>
        <button
          v-for="g in groups"
          :key="g"
          :aria-pressed="group === g"
          @click="group = g"
        >
          {{ g }} {{ every.filter((r) => r.type === g).length }}
        </button>
      </div>
      <div class="results">
        <template v-for="(c, index) in results" :key="c.href">
          <h3 v-if="results[index - 1]?.type !== c.type">{{ c.type }}</h3>
          <button @click="follow(c.href)">
            <span
              >{{ highlight(c.label, query)[0]
              }}<mark>{{ highlight(c.label, query)[1] }}</mark
              >{{ highlight(c.label, query)[2] }}</span
            ><small>{{ c.info }}</small>
          </button>
        </template>
        <p v-if="!results.length">
          {{
            t(
              '未找到结果，试试 Neo4j 或 LangMem。',
              'No matches. Try Neo4j or LangMem.',
            )
          }}
        </p>
      </div>
    </div>
  </dialog>
  <dialog
    v-if="!page"
    aria-label="Agentic RAG"
    ref="cover"
    class="zoom"
    @click="cover?.close()"
  >
    <button aria-label="Close"><Icon name="close" /></button
    ><img v-if="zoom" :src="base + 'cover.png'" alt="Agentic RAG" />
  </dialog>
</template>
