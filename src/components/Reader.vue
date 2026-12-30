<script setup lang="ts">
import { parseBackup, type Library } from '../library';
import { practice } from '../data/practice';
import { ref, computed } from 'vue';
import { chapters, tracks } from '../data/book';
import { topics, related } from '../data/topics';
import { lessons } from '../data/lessons';
import Outline from './Outline.vue';
const { n, home, en, read, library, track } = defineProps<{
  n: number;
  home: string;
  en: boolean;
  read: number[];
  library: Library;
  track: number;
}>();
defineEmits<{ toggle: [number] }>();
const l = en ? 1 : 0,
  lesson = lessons[n - 1],
  chapter = chapters[n - 1];
const {
  size,
  stars,
  notes,
  last,
  draft,
  editing,
  conflicts,
  failed,
  download,
  resumeTrack,
} = library;
const focus = ref(false),
  filter = ref(0),
  preview = ref<ReturnType<typeof parseBackup>>(),
  message = ref('');
const resume = computed(() =>
  resumeTrack.value >= 0 &&
  tracks[resumeTrack.value]?.[4].some((k) => k === last.value)
    ? '?track=' + resumeTrack.value
    : '',
);
const path = computed(() =>
  tracks[track]?.[4].some((i) => i === n) ? tracks[track] : undefined,
);
const place = computed(() => path.value?.[4].findIndex((i) => i === n) ?? -1);
const next = computed(() => path.value?.[4][place.value + 1]);
const route = computed(() => (path.value ? '?track=' + track : ''));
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
  library.change('size', String(size.value));
}
function star(i: number) {
  library.flip('star:' + i);
}
function updateNote(e: Event) {
  library.edit((e.target as HTMLTextAreaElement).value);
}
async function inspect(e: Event) {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0];
  message.value = '';
  preview.value = undefined;
  input.value = '';
  if (!file) return;
  try {
    if (file.size > 32 * 1024 * 1024) throw Error();
    preview.value = parseBackup(await file.text());
  } catch {
    message.value = en
      ? 'Invalid backup or file over 32 MiB. No changes made.'
      : '备份格式错误或文件超过 32 MiB，原记录未改变。';
  }
}
function restore() {
  if (!preview.value) return;
  library.merge(preview.value);
  preview.value = undefined;
  message.value = failed.value
    ? en
      ? 'Export unsaved changes.'
      : '请导出尚未保存的记录。'
    : en
      ? 'Records merged.'
      : '已合并记录。';
}
function combine() {
  library.resolve(
    [
      ...new Set(
        library
          .versions(n)
          .map((v) => v.text)
          .filter(Boolean),
      ),
    ].join('\n\n'),
  );
}
</script>
<template>
  <template v-if="!n">
    <div class="row desk">
      <div>
        <h3>
          {{ en ? 'Chapters read' : '已读章节' }} · {{ read.length }} / 19
        </h3>
        <progress max="19" :value="read.length"></progress>
      </div>
      <a
        class="btn primary"
        :href="home + 'reader/' + (last || 1) + '/' + resume"
        >{{ last ? (en ? 'Resume' : '继续阅读') : en ? 'Start' : '开始阅读' }} ·
        {{ last || 1 }} {{ resume ? tracks[resumeTrack][l] : '' }} →</a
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
    <section class="importer">
      <label
        >{{ en ? 'Import JSON backup' : '导入 JSON 备份' }}
        <input type="file" accept=".json,application/json" @change="inspect"
      /></label>
      <div v-if="preview">
        <p>
          {{
            en
              ? 'Read · Bookmarks · Notes · Following'
              : '已读 · 收藏 · 笔记 · 关注'
          }}　{{ preview.read.length }} / {{ preview.stars.length }} /
          {{ Object.keys(preview.notes).length }} /
          {{ preview.watched?.length || 0 }}
        </p>
        <p>
          {{
            en
              ? 'Existing records stay. Different notes are kept separately for review.'
              : '合并时保留已有记录。同章不同笔记将作为独立版本，进入对应章节后可选择或合并。'
          }}
        </p>
        <button class="btn primary merge" @click="restore">
          {{ en ? 'Confirm merge' : '确认合并' }}
        </button>
        <button class="btn" @click="preview = undefined">
          {{ en ? 'Cancel' : '取消' }}
        </button>
      </div>
      <p role="status">{{ message }}</p>
    </section>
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
      <a
        v-if="conflicts.includes(c.n)"
        class="jump"
        :href="home + 'reader/' + c.n + '/#note'"
        >{{ en ? 'Review versions' : '查看冲突版本' }} →</a
      >
      <p v-if="notes[c.n]">{{ notes[c.n] }}</p>
    </article></template
  >
  <template v-else>
    <div class="tabs reading-bar">
      <a :href="home + 'reader/' + route">← {{ en ? 'Desk' : '阅读记录' }}</a>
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
    <div v-if="path" class="path-info">
      <a :href="home + route + '#contents'"
        >{{ path[l] }} · {{ place + 1 }} / {{ path[4].length }}</a
      >
      <a
        class="next-stop"
        v-if="next"
        :href="home + 'reader/' + next + '/' + route"
        >{{ en ? 'Next on path' : '路线下一站' }} · {{ next }} →</a
      >
      <span v-else>{{ en ? 'End of path' : '路线终点' }}</span>
    </div>
    <div class="reading" :class="{ focus }">
      <section class="prose" :style="{ fontSize: size + 'px' }">
        <h1 v-if="focus" class="focus-heading">
          {{ n }} · {{ chapter[1 + l] }}
        </h1>
        <small>CH. {{ n }} &nbsp; / &nbsp; P. {{ chapter[0] }}</small>
        <h2>{{ lesson[l] }}</h2>
        <p>{{ chapter[3 + l] }}</p>
        <p>{{ lesson[2 + l] }}</p>
        <div class="case">
          <strong>{{ en ? 'Test case' : '对照案例' }}</strong>
          <p>{{ practice[n - 1][l] }}</p>
          <details>
            <summary>
              {{ en ? 'Check your reasoning' : '查看判断依据' }}
            </summary>
            <p>{{ practice[n - 1][2 + l] }}</p>
          </details>
        </div>
        <h3>{{ en ? 'Try it' : '动手验证' }}</h3>
        <p>{{ lesson[4 + l] }}</p>
        <blockquote>{{ lesson[6 + l] }}</blockquote>
        <div class="connections">
          <a :href="home + 'labs/#lab' + n"
            >{{ en ? 'Lab guide' : '实验与资料' }} ↗</a
          >
          <template v-for="(g, i) in topics" :key="i"
            ><a
              v-if="
                related(i).includes(n) ||
                g.nodes.some((s) => Number(s[2]) === n)
              "
              :href="
                home +
                'map/#' +
                (i + 1) +
                '-' +
                (Math.max(
                  0,
                  g.nodes.findIndex((s) => Number(s[2]) === n),
                ) +
                  1)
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
              n === 19
                ? en
                  ? 'Desk'
                  : '阅读记录'
                : en
                  ? 'Next in book'
                  : '按章顺读'
            }}
            →</a
          >
        </div>
      </section>
      <aside>
        <label for="note">{{ en ? 'Chapter notes' : '本章笔记' }}</label>
        <textarea
          id="note"
          :value="draft"
          @focus="editing = true"
          maxlength="1000000"
          @input="updateNote"
          :placeholder="
            en ? 'Record evidence or a question…' : '记录实验结果、疑问或页码…'
          "
        ></textarea>
        <section class="conflict" v-if="conflicts.includes(n)">
          <strong role="alert">{{
            en
              ? 'Two or more versions. Review before choosing.'
              : '本章有多份笔记，请核对后再选择。'
          }}</strong>
          <div v-for="(v, i) in library.versions(n)" :key="v.key">
            <p>{{ v.text || (en ? 'Empty' : '空白') }}</p>
            <button class="btn" @click="library.resolve(v.text)">
              {{ en ? 'Keep only' : '仅保留版本' }} {{ i + 1 }}
            </button>
          </div>
          <button class="btn primary" @click="combine">
            {{ en ? 'Combine all' : '合并全部内容' }}
          </button>
        </section>
        <p v-if="!failed">
          {{ en ? 'Autosaved locally' : '自动保存在本机浏览器' }}
        </p>
        <button class="accent" @click="download">
          {{ en ? 'Export records' : '导出记录' }} ↓
        </button>
      </aside>
    </div>
  </template>
</template>
