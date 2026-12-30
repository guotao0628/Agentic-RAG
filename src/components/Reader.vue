<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { chapters } from '../data/book';
import { topics } from '../data/topics';
import { lessons } from '../data/lessons';
import Outline from './Outline.vue';
const { n, home, en, read } = defineProps<{
  n: number;
  home: string;
  en: boolean;
  read: number[];
}>();
defineEmits<{ toggle: [number] }>();
const l = en ? 1 : 0,
  lesson = lessons[n - 1],
  chapter = chapters[n - 1];
const size = ref(18),
  focus = ref(false),
  filter = ref(0),
  notes = ref<Record<number, string>>({}),
  stars = ref<number[]>([]),
  last = ref(0),
  error = ref(false);
const selected = computed(() =>
  chapters
    .map((c, i) => ({ n: i + 1, title: c[1 + l] }))
    .filter(
      (c) =>
        [
          true,
          stars.value.includes(c.n),
          Boolean(notes.value[c.n]),
          read.includes(c.n),
          !read.includes(c.n),
        ][filter.value],
    ),
);
function save() {
  try {
    localStorage.setItem(
      'rag-desk',
      JSON.stringify({
        notes: notes.value,
        stars: stars.value,
        size: size.value,
        last: last.value,
      }),
    );
    error.value = false;
  } catch {
    error.value = true;
  }
}
onMounted(() => {
  try {
    const data = JSON.parse(localStorage.getItem('rag-desk') || '{}');
    for (let i = 1; i <= 19; i++) {
      if (typeof data.notes?.[i] === 'string') notes.value[i] = data.notes[i];
      if (data.stars?.includes(i)) stars.value.push(i);
    }
    if (data.size >= 16 && data.size <= 26) size.value = Number(data.size);
    last.value =
      n ||
      (Number.isInteger(data.last) && data.last > 0 && data.last <= 19
        ? data.last
        : 0);
    if (n) save();
  } catch {
    error.value = true;
  }
});
function updateNote(e: Event) {
  notes.value[n] = (e.target as HTMLTextAreaElement).value;
  save();
}
function star(id: number) {
  stars.value = stars.value.includes(id)
    ? stars.value.filter((v) => v !== id)
    : [...stars.value, id];
  save();
}
function download() {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            version: 1,
            read,
            notes: notes.value,
            stars: stars.value,
            last: last.value,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'agentic-rag-reading.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
</script>
<template>
  <p v-if="error" role="alert">
    {{
      en ? 'Local save failed. Export a copy.' : '本地保存失败，请及时导出。'
    }}
  </p>
  <template v-if="!n">
    <div class="row desk">
      <div>
        <h3>
          {{ en ? 'Chapters read' : '已读章节' }} · {{ read.length }} / 19
        </h3>
        <progress max="19" :value="read.length"></progress>
      </div>
      <a class="btn primary" :href="home + 'reader/' + (last || 1) + '/'"
        >{{ last ? (en ? 'Resume' : '继续阅读') : en ? 'Start' : '开始阅读' }} ·
        {{ last || 1 }} →</a
      >
      <button class="btn" @click="download">
        {{ en ? 'Export records' : '导出阅读记录' }}
      </button>
    </div>
    <p>
      {{
        en
          ? 'Saved in this browser. Exports include plain-text notes.'
          : '记录保存在当前浏览器。导出的 JSON 含明文笔记，请妥善保管。'
      }}
    </p>
    <div class="tabs">
      <button
        v-for="(k, i) in en
          ? ['All', 'Bookmarks', 'Notes', 'Read', 'Unread']
          : ['全部', '收藏', '笔记', '已读', '未读']"
        :key="k"
        :aria-pressed="i === filter"
        @click="filter = i"
      >
        {{ k }}
      </button>
    </div>
    <p v-if="!selected.length">
      {{ en ? 'No matching chapters yet.' : '当前分类暂无记录。' }}
    </p>
    <article v-for="c in selected" :key="c.n" class="shelf">
      <div class="row">
        <a :href="home + 'reader/' + c.n + '/'"
          >{{ c.n }} · {{ c.title }} {{ read.includes(c.n) ? '✓' : '' }}</a
        ><button
          :aria-label="en ? 'Bookmark' : '收藏章节'"
          :aria-pressed="stars.includes(c.n)"
          @click="star(c.n)"
        >
          {{ stars.includes(c.n) ? '★' : '☆' }}
        </button>
      </div>
      <p v-if="notes[c.n]">{{ notes[c.n] }}</p>
    </article></template
  >
  <template v-else>
    <div class="tabs reading-bar">
      <a :href="home + 'reader/'">← {{ en ? 'Desk' : '阅读记录' }}</a>
      <button @click="star(n)" :aria-pressed="stars.includes(n)">
        {{
          stars.includes(n)
            ? en
              ? '★ Saved'
              : '★ 已收藏'
            : en
              ? '☆ Save'
              : '☆ 收藏'
        }}
      </button>
      <button @click="$emit('toggle', n)" :aria-pressed="read.includes(n)">
        {{
          read.includes(n)
            ? en
              ? '✓ Read'
              : '✓ 已读'
            : en
              ? 'Mark read'
              : '标记已读'
        }}
      </button>
      <button
        @click="
          size -= 2;
          save();
        "
        :disabled="size <= 16"
      >
        A−</button
      ><button
        @click="
          size += 2;
          save();
        "
        :disabled="size >= 26"
      >
        A+
      </button>
      <button @click="focus = !focus" :aria-pressed="focus">
        {{
          focus ? (en ? 'Exit focus' : '退出专注') : en ? 'Focus' : '专注阅读'
        }}
      </button>
    </div>
    <div class="reading" :class="{ focus }">
      <section class="prose" :style="{ fontSize: size + 'px' }">
        <small>CH. {{ n }} &nbsp; / &nbsp; P. {{ chapter[0] }}</small>
        <h2>{{ lesson[l] }}</h2>
        <p>{{ chapter[3 + l] }}</p>
        <p>{{ lesson[2 + l] }}</p>
        <h3>{{ en ? 'Try it' : '动手验证' }}</h3>
        <p>{{ lesson[4 + l] }}</p>
        <blockquote>{{ lesson[6 + l] }}</blockquote>
        <div class="connections">
          <a :href="home + 'labs/#lab' + n"
            >{{ en ? 'Lab guide' : '实验与资料' }} ↗</a
          >
          <template v-for="(g, i) in topics" :key="i"
            ><a
              v-if="g.nodes.some((s) => Number(s[2]) === n)"
              :href="
                home +
                'map/#' +
                (i + 1) +
                '-' +
                (g.nodes.findIndex((s) => Number(s[2]) === n) + 1)
              "
              >{{ g.title[l] }} ↗</a
            ></template
          >
        </div>
        <details>
          <summary>
            {{ en ? 'Printed contents · Chinese' : '纸书目录与页码' }}
          </summary>
          <Outline :n="n" />
        </details>
        <div class="row pager">
          <a v-if="n > 1" :href="home + 'reader/' + (n - 1) + '/'"
            >← {{ en ? 'Previous' : '上一章' }}</a
          >
          <a :href="home + 'reader/' + (n < 19 ? n + 1 + '/' : '')"
            >{{
              n === 19 ? (en ? 'Desk' : '阅读记录') : en ? 'Next' : '下一章'
            }}
            →</a
          >
        </div>
      </section>
      <aside>
        <label for="note">{{ en ? 'Chapter notes' : '本章笔记' }}</label>
        <textarea
          id="note"
          :value="notes[n]"
          @input="updateNote"
          :placeholder="
            en ? 'Record evidence or a question…' : '记录实验结果、疑问或页码…'
          "
        ></textarea>
        <p>{{ en ? 'Autosaved locally' : '自动保存在本机浏览器' }}</p>
        <button class="accent" @click="download">
          {{ en ? 'Export records' : '导出记录' }} ↓
        </button>
      </aside>
    </div>
  </template>
</template>
