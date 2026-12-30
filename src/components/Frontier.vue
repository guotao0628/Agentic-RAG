<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { ref } from 'vue';
import { papers } from '../data/papers';
import { topics } from '../data/topics';
import type { Library } from '../library';
const { home, en, library } = defineProps<{
  home: string;
  en: boolean;
  library: Library;
}>();
const l = en ? 1 : 0;
const { watched } = library;
const only = ref(false),
  status = ref<Record<string, string>>({});
function watchPaper(id: string) {
  library.flip('watch:' + id);
}
async function refresh(repo: string) {
  status.value[repo] = '…';
  try {
    const r = await fetch(
      'https://api.github.com/repos/' + repo + '/commits?per_page=1',
      { signal: AbortSignal.timeout(9000) },
    );
    if (!r.ok) throw Error();
    const [item] = await r.json();
    status.value[repo] =
      item.commit.committer.date.slice(0, 10) +
      ' · ' +
      item.sha.slice(0, 7) +
      ' · ' +
      item.commit.message.split('\n')[0].slice(0, 100);
  } catch {
    status.value[repo] = en
      ? 'Unavailable. Open the commit history below.'
      : '暂时无法查询，请查看下方提交记录。';
  }
}
function reset() {
  only.value = false;
}
onMounted(() => window.addEventListener('reset-filters', reset));
onUnmounted(() => window.removeEventListener('reset-filters', reset));
</script>
<template>
  <div class="tabs">
    <button @click="only = false" :aria-pressed="!only">
      {{ en ? 'All topics' : '全部专题' }}</button><button
      @click="only = true"
      :aria-pressed="only"
    >
      {{ en ? 'Watchlist' : '我的关注' }} · {{ watched.length }}</button
    ><a
      href="https://arxiv.org/search/?query=agentic+retrieval+augmented+generation&searchtype=all&order=-announced_date_first&size=50"
      target="_blank"
      rel="noopener"
      >{{ en ? 'Latest papers on arXiv' : 'arXiv 最新论文' }} ↗</a
    >
  </div>

  <p v-if="only && !watched.length">
    {{
      en
        ? 'Follow a topic to save it here.'
        : '在全部专题中点击「关注」，即可在这里查看。'
    }}
  </p>
  <section class="papers">
    <article
      v-for="(g, i) in topics"
      :id="'paper' + (i + 1)"
      :key="g.paper"
      v-show="!only || watched.includes(g.paper)"
    >
      <div class="row">
        <a class="accent" :href="home + 'map/#' + (i + 1) + '-1'"
          >{{ g.title[l] }} ↗</a
        ><button
          :aria-pressed="watched.includes(g.paper)"
          @click="watchPaper(g.paper)"
        >
          {{
            watched.includes(g.paper)
              ? en
                ? '★ Following'
                : '★ 已关注'
              : en
                ? '☆ Follow'
                : '☆ 关注'
          }}
        </button>
      </div>
      <small
        >arXiv · 20{{ g.paper.slice(0, 2) }}.{{ g.paper.slice(2, 4) }} ·
        {{ en ? 'First posted' : '首次提交' }}</small
      >
      <h3>{{ g.headline[l] }}</h3>
      <p>{{ g.body[l] }}</p>
      <a
        class="paper"
        :href="'https://arxiv.org/abs/' + g.paper"
        target="_blank"
        rel="noopener"
        >{{ g.name }} ↗</a
      >
      <div class="project" :id="'repo' + (i + 1)">
        <a :href="'https://github.com/' + g.repo" target="_blank" rel="noopener"
          >{{ g.repo }} ↗</a
        >
        <button :disabled="status[g.repo] === '…'" @click="refresh(g.repo)">
          {{ en ? 'Check latest commit' : '查询最新提交' }}
        </button>
      </div>
      <a class="jump" :href="'https://github.com/' + g.repo + '/releases'"
        >{{ en ? 'Release history' : '版本发布记录' }} ↗</a
      >
      <p role="status">{{ status[g.repo] }}</p>
      <a
        class="accent"
        :href="'https://github.com/' + g.repo + '/commits'"
        target="_blank"
        rel="noopener"
        >{{ en ? 'Commit history' : '提交记录' }} ↗</a
      >
    </article>
  </section>
  <h2>{{ en ? 'Paper tracker' : '论文追踪' }}</h2>
  <p>
    {{
      en
        ? 'Selected arXiv preprints by first submission month. Use the arXiv link above for new results.'
        : '按首次提交月份整理的 arXiv 预印本。顶部检索入口可查看新提交的论文。'
    }}
  </p>
  <div
    class="literature"
    :id="'arxiv-' + id"
    v-for="[id, title, n, zh, eng] in papers"
    :key="id"
    v-show="!only || watched.includes(id)"
  >
    <div class="row">
      <small>20{{ id.slice(0, 2) }}.{{ id.slice(2, 4) }} · arXiv</small
      ><button :aria-pressed="watched.includes(id)" @click="watchPaper(id)">
        {{
          watched.includes(id)
            ? en
              ? '★ Following'
              : '★ 已关注'
            : en
              ? '☆ Follow'
              : '☆ 关注'
        }}
      </button>
    </div>
    <h3>
      <a :href="'https://arxiv.org/abs/' + id" target="_blank" rel="noopener"
        >{{ title }} ↗</a
      >
    </h3>
    <p>{{ en ? eng : zh }}</p>
    <a class="jump" :href="home + 'reader/' + n + '/'"
      >{{ en ? 'Chapter' : '关联章节' }} {{ n }} →</a
    >
  </div>
</template>
