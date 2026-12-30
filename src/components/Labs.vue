<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { numberOf, matches, platform } from '../search';
import { practice } from '../data/practice';
import { ref, computed } from 'vue';
import { lessons } from '../data/lessons';
import { chapterDir, codeRoot, hasFiles } from '../data/site';
import { chapters } from '../data/book';
import files from '../data/files.json';
const { en, home } = defineProps<{ en: boolean; home: string }>();
const win = ref(true),
  query = ref('');
const found = computed(() =>
  lessons.map((r, i) => {
    const id = numberOf(query.value);
    return id !== null
      ? id === i + 1
      : matches(
          query.value,
          platform(i),
          ...chapters[i].slice(1).map(String),
          ...r,
          ...files[i],
        );
  }),
);
function reset() {
  query.value = '';
}
onMounted(() => window.addEventListener('reset-filters', reset));
onUnmounted(() => window.removeEventListener('reset-filters', reset));
</script>
<template>
  <div class="lab-search">
    <input
      class="find"
      type="search"
      v-model="query"
      :aria-label="en ? 'Filter labs' : '筛选实验'"
      :placeholder="en ? 'Chapter, tool or file' : '章号、工具或文件名'"
    />
    <span role="status">{{ found.filter(Boolean).length }} / 19</span>
    <button class="btn" @click="query = ''" v-if="query">
      {{ en ? 'Clear' : '清除' }}
    </button>
  </div>
  <a class="jump" href="#experiments"
    >{{ en ? 'Skip setup' : '跳过环境配置，查看实验' }} ↓</a
  >
  <div class="setup">
    <div>
      <h3>{{ en ? 'Prepare an isolated notebook' : '准备独立的实验环境' }}</h3>
      <p>
        {{
          en
            ? 'Download the companion repository and work in its root directory. Choose Python 3 with venv. Review the dependency cells in each notebook before running.'
            : '下载配套仓库并进入解压后的根目录，使用带 venv 的 Python 3。先检查各 Notebook 的依赖安装单元，再按章运行。'
        }}
      </p>
      <div class="connections">
        <a :href="codeRoot">{{ en ? 'Packt repository' : '原版代码仓库' }} ↗</a
        ><a href="https://www.wqyunpan.com/preview.html?id=595564"
          >{{ en ? 'Chinese edition files' : '中文版资料' }} ↗</a
        >
      </div>
    </div>
    <div>
      <div class="tabs">
        <button @click="win = true" :aria-pressed="win">
          Windows · PowerShell</button
        ><button @click="win = false" :aria-pressed="!win">
          macOS / Linux
        </button>
      </div>
      <pre
        >{{
          win
            ? 'py -3 -m venv .venv\n.\\.venv\\Scripts\\Activate.ps1'
            : 'python3 -m venv .venv\nsource .venv/bin/activate'
        }}
python -m pip install notebook
python -m notebook</pre>
    </div>
  </div>
  <details>
    <summary>
      {{
        en
          ? 'API keys, dependencies and troubleshooting'
          : '密钥、依赖与常见问题'
      }}
    </summary>
    <p>
      {{
        en
          ? 'Check the selected kernel against your virtual environment. Read the chapter setup before using env.txt. Keep API keys outside notebooks and version control. Model and search services may charge fees. Chapter 13 uses Protégé and chapter 14 uses Neo4j.'
          : '导入失败时先核对 Notebook 内核与虚拟环境。按章节说明检查 env.txt 的用途。OpenAI、Tavily、Together AI 等服务可能收费，密钥请保存在本地环境中，不要写进笔记或提交到仓库。第 13 章用 Protégé 打开本体，第 14 章需要 Neo4j。'
      }}
    </p>
    <div class="connections">
      <a href="https://docs.python.org/3/library/venv.html">Python venv ↗</a
      ><a href="https://jupyter.org/install">Jupyter ↗</a
      ><a href="https://protege.stanford.edu/">Protégé ↗</a
      ><a href="https://neo4j.com/docs/">Neo4j ↗</a>
    </div>
  </details>
  <div id="experiments"></div>
  <article
    v-for="(r, i) in lessons"
    :key="i"
    :id="'lab' + (i + 1)"
    class="lab"
    v-show="found[i]"
  >
    <small
      >{{ en ? 'CHAPTER' : '第' }} {{ i + 1 }} {{ en ? '' : '章' }} ·
      {{
        i === 12
          ? 'Protégé'
          : hasFiles(i + 1)
            ? 'Jupyter'
            : en
              ? 'Companion exercise'
              : '导读练习'
      }}</small
    >
    <h3>{{ chapters[i][en ? 2 : 1] }}</h3>
    <p>{{ r[en ? 5 : 4] }}</p>
    <details>
      <summary>
        {{ en ? 'Test case and expected behavior' : '示例输入与预期表现' }}
      </summary>
      <p>{{ practice[i][en ? 1 : 0] }}</p>
      <p>{{ practice[i][en ? 3 : 2] }}</p>
      <p v-if="files[i].length">
        {{
          en
            ? 'Files pinned to Packt 38f6c4a. Check requirements locally before running. Hosted APIs may incur costs.'
            : '资料固定在 Packt 38f6c4a 版本。运行前检查本机依赖，外部 API 可能收费。'
        }}
      </p>
    </details>
    <p>
      <b>{{ en ? 'Check · ' : '验收 · ' }}</b>{{ r[en ? 7 : 6] }}
    </p>
    <div class="connections">
      <a :href="home + 'reader/' + (i + 1) + '/'"
        >{{ en ? 'Read guide' : '阅读导读' }} →</a
      ><a v-if="hasFiles(i + 1)" :href="chapterDir(i + 1)"
        >{{ en ? 'Chapter files' : '章节资料' }} ↗</a
      >
      <a
        v-for="file in files[i]"
        :key="file"
        :href="
          codeRoot + '/blob/38f6c4a30f4bf87e38ca2ed636f12f3f843e103b/' + file
        "
        target="_blank"
        rel="noopener"
        >{{ file.split('/').pop() }} ↗</a
      >
    </div>
  </article>
  <p class="no-labs">
    {{ en ? 'No matching labs.' : '没有匹配的实验，请更换关键词。' }}
  </p>
</template>
