<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { topics, related } from '../data/topics';
import { chapters } from '../data/book';
const { en, home, travel } = defineProps<{
  en: boolean;
  home: string;
  travel: string;
}>();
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
  step.value =
    b > 0 && b <= topics[tab.value].nodes.length && Number.isInteger(b)
      ? b - 1
      : 0;
}
onMounted(() => {
  sync();
  window.addEventListener('hashchange', sync);
});
onUnmounted(() => window.removeEventListener('hashchange', sync));
const topic = computed(() => topics[tab.value]),
  node = computed(() => topic.value.nodes[step.value]);
const coords = computed(() =>
  tab.value === 4
    ? [
        [13, 22],
        [50, 22],
        [87, 22],
        [50, 78],
        [13, 78],
        [87, 78],
      ]
    : tab.value === 1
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
function condition(a: number, b: number) {
  const labels: Record<string, string[]> = {
    '4-2-3': ['验证失败', 'Failed check'],
    '4-1-3': ['未命中', 'Miss'],
    '4-2-5': ['验证通过', 'Valid hit'],
    '4-4-0': ['清理失效条目后', 'After expiry'],
    '4-1-2': ['命中候选', 'Candidate found'],
    '2-3-0': ['需要更多信息', 'More evidence needed'],
    '2-3-4': ['满足停止条件', 'Stop condition met'],
  };
  return labels[[tab.value, a, b].join('-')]?.[l] || '';
}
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
  <div class="node-summary" role="status">
    {{ node[l] }} · {{ node[3 + l] }}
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
      <template v-if="tab === 4">
        <span class="branch" style="top: 50%; left: 13%">{{
          en ? 'Expire' : '失效'
        }}</span>
        <span class="branch" style="top: 50%; left: 50%">{{
          en ? 'Miss' : '未命中'
        }}</span>
        <span class="branch" style="top: 50%; left: 68.5%">{{
          en ? 'Fail' : '失败'
        }}</span>
        <span class="branch" style="top: 50%; left: 87%">{{
          en ? 'Valid' : '通过'
        }}</span>
      </template>
      <a
        v-for="(s, i) in topic.nodes"
        :key="i"
        :href="'#' + (tab + 1) + '-' + (i + 1)"
        :style="{ left: coords[i][0] + '%', top: coords[i][1] + '%' }"
        :aria-current="step === i"
        :aria-label="i + 1 + ' ' + s[l] + ' · ' + s[3 + l]"
        ><small>0{{ i + 1 }}</small
        >{{ s[l] }}</a
      >
    </div>
    <aside aria-live="polite">
      <small>{{ topic.title[l] }} / 0{{ step + 1 }}</small>
      <h2>{{ node[l] }}</h2>
      <p>{{ node[3 + l] }}</p>
      <a class="jump" :href="home + 'reader/' + node[2] + '/' + travel"
        >{{ en ? 'Read' : '阅读' }} {{ node[2] }} ·
        {{ chapters[node[2] - 1][1 + l] }} →</a
      ><a class="jump" :href="home + 'labs/' + travel + '#lab' + node[2]"
        >{{ en ? 'Experiment' : '对应实验' }} ↗</a
      >
    </aside>
  </div>
  <details class="text-flow">
    <summary>
      {{
        en
          ? 'Text view · prerequisites and branches'
          : '文字版 · 节点条件与分支去向'
      }}
    </summary>
    <ol>
      <li v-for="(s, i) in topic.nodes" :key="i">
        <a :href="'#' + (tab + 1) + '-' + (i + 1)" @click="jump">{{ s[l] }}</a>
        · {{ s[3 + l] }}
        <div
          v-for="[a, b] in topic.edges.filter((edge) => edge[0] === i)"
          :key="b"
        >
          {{ condition(a, b) }} {{ en ? 'Next' : '下一步' }} →
          {{ topic.nodes[b][l] }}
        </div>
        <div v-if="!topic.edges.some((edge) => edge[0] === i)">
          {{ en ? 'End of this path' : '此路径结束' }}
        </div>
      </li>
    </ol>
  </details>
  <section v-if="tab === 4" class="case cache">
    <h3>
      {{ en ? 'Which path does the request take?' : '本次查询走哪条路径？' }}
    </h3>
    <p>
      {{
        en
          ? 'A hit must pass validation. A miss or a failed check triggers retrieval, generation and a verified write. Expiration and eviction run separately.'
          : '相似度达标后还要验证。未命中或验证失败时重新检索、生成，经核实再写回。过期和淘汰属于独立的生命周期策略。'
      }}
    </p>
    <a href="#5-6" @click="jump"
      >01 → 02 → 03 → 06　{{
        en
          ? 'Paraphrase, same date and access scope, current source. Reuse.'
          : '同义改写，日期、权限一致且来源有效，直接复用。'
      }}</a
    >
    <a href="#5-4" @click="jump"
      >01 → 02 → 03 → 04　{{
        en
          ? 'Date changed. Reject the match and fetch fresh evidence.'
          : '日期变化，近义候选验证失败，重新检索。'
      }}</a
    >
    <a href="#5-5" @click="jump"
      >05 → 01 → 02 → 04　{{
        en
          ? 'Expired entry removed. A miss leads to a refill.'
          : '缓存到期，清除旧条目。新查询未命中，重新生成并写回。'
      }}</a
    >
  </section>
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
      v-for="n in [
        ...new Set([...topic.nodes.map((s) => s[2]), ...related(tab)]),
      ]"
      :key="n"
      :href="home + 'reader/' + n + '/' + travel"
      >{{ n }} · {{ chapters[n - 1][1 + l] }}</a
    >
  </div>
  <a class="jump" :href="home + 'frontier/#paper' + (tab + 1)"
    >{{ en ? 'Related research' : '关联专栏' }} · {{ topic.headline[l] }} →</a
  >
</template>
