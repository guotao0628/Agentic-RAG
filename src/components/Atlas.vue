<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { topics } from '../data/topics';
import { chapters } from '../data/book';
const { en, home } = defineProps<{ en: boolean; home: string }>();
const l = en ? 1 : 0;
const tab = ref(0),
  step = ref(0);
const flows = [
  [
    '离线索引',
    'Indexing',
    [
      [1, 1],
      [1, 2],
      [1, 3],
    ],
  ],
  [
    '在线问答',
    'Online query',
    [
      [3, 1],
      [5, 2],
      [2, 4],
      [2, 5],
      [1, 5],
    ],
  ],
  [
    '关系查证',
    'Graph lookup',
    [
      [3, 2],
      [4, 3],
      [4, 4],
      [4, 5],
    ],
  ],
  [
    '反馈回路',
    'Feedback',
    [
      [3, 3],
      [3, 4],
      [6, 4],
      [3, 1],
    ],
  ],
] as const;
function jump() {
  document.querySelector('.diagram')?.scrollIntoView({ block: 'center' });
}
function sync() {
  const [a, b] = location.hash.slice(1).split('-').map(Number);
  tab.value = topics[a - 1] ? a - 1 : 0;
  step.value = b > 0 && b <= 5 && Number.isInteger(b) ? b - 1 : 0;
}
onMounted(() => {
  sync();
  window.addEventListener('hashchange', sync);
});
onUnmounted(() => window.removeEventListener('hashchange', sync));
const topic = computed(() => topics[tab.value]),
  node = computed(() => topic.value.nodes[step.value]);
const coords = computed(() =>
  tab.value === 1
    ? [
        [12, 50],
        [37, 19],
        [37, 81],
        [63, 50],
        [88, 50],
      ]
    : tab.value === 5
      ? [
          [13, 50],
          [50, 15],
          [50, 50],
          [50, 85],
          [87, 50],
        ]
      : [
          [13, 22],
          [50, 22],
          [87, 22],
          [87, 78],
          [50, 78],
        ],
);
function line(a: number, b: number) {
  const [x, y] = coords.value[a],
    [u, v] = coords.value[b];
  const dx = u - x,
    dy = v - y,
    f = 1 / Math.max(Math.abs(dx) / 12, Math.abs(dy) / 12);
  return [x, y, u - dx * f, v - dy * f];
}
</script>
<template>
  <div class="tabs">
    <a
      v-for="(g, i) in topics"
      :key="i"
      :href="'#' + (i + 1) + '-1'"
      :aria-current="tab === i"
      >{{ g.title[l] }}</a
    >
  </div>
  <div class="atlas">
    <div class="diagram">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <marker
            id="arrowhead"
            markerWidth="5"
            markerHeight="6"
            refX="4"
            refY="3"
            orient="auto"
          >
            <path d="M0 0L5 3L0 6Z" fill="#7193e2" />
          </marker>
        </defs>
        <line
          v-for="([a, b], i) in topic.edges"
          :key="i"
          :x1="line(a, b)[0]"
          :y1="line(a, b)[1]"
          :x2="line(a, b)[2]"
          :y2="line(a, b)[3]"
          stroke="#7193e2"
          stroke-width=".58"
          marker-end="url(#arrowhead)"
        />
      </svg>
      <a
        v-for="(s, i) in topic.nodes"
        :key="i"
        :href="'#' + (tab + 1) + '-' + (i + 1)"
        :style="{ left: coords[i][0] + '%', top: coords[i][1] + '%' }"
        :aria-current="step === i"
        ><small>0{{ i + 1 }}</small
        >{{ s[l] }}</a
      >
    </div>
    <aside>
      <small>{{ topic.title[l] }} / 0{{ step + 1 }}</small>
      <h2>{{ node[l] }}</h2>
      <p>{{ node[3 + l] }}</p>
      <a class="jump" :href="home + 'reader/' + node[2] + '/'"
        >{{ en ? 'Read' : '阅读' }} {{ node[2] }} ·
        {{ chapters[node[2] - 1][1 + l] }} →</a
      ><a class="jump" :href="home + 'labs/#lab' + node[2]"
        >{{ en ? 'Experiment' : '对应实验' }} ↗</a
      >
    </aside>
  </div>
  <details class="architecture" open>
    <summary>
      {{
        en
          ? 'System architecture · explore the data paths'
          : '系统架构 · 选择模块查看数据流'
      }}
    </summary>
    <div v-for="([cn, eng, ids], i) in flows" :key="i" class="flow">
      <b>{{ en ? eng : cn }}</b>
      <template v-for="([group, k], j) in ids" :key="j"
        ><span v-if="j">→</span
        ><a :href="'#' + group + '-' + k" @click="jump">{{
          topics[group - 1].nodes[k - 1][l]
        }}</a></template
      >
    </div>
  </details>
  <h3>{{ en ? 'Chapter connections' : '章节关联' }}</h3>
  <div class="connections">
    <a
      v-for="n in [...new Set(topic.nodes.map((s) => s[2]))]"
      :key="n"
      :href="home + 'reader/' + n + '/'"
      >{{ n }} · {{ chapters[n - 1][1 + l] }}</a
    >
  </div>
  <a class="jump" :href="home + 'frontier/#paper' + (tab + 1)"
    >{{ en ? 'Related research' : '关联专栏' }} · {{ topic.headline[l] }} →</a
  >
</template>
