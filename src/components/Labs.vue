<script setup lang="ts">
import { ref } from 'vue';
import { lessons } from '../data/lessons';
import { chapterDir, codeRoot, hasFiles } from '../data/site';
import { chapters } from '../data/book';
import files from '../data/files.json';
const { en, home } = defineProps<{ en: boolean; home: string }>();
const win = ref(true),
  query = ref('');
</script>
<template>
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
  <input
    class="find"
    type="search"
    v-model="query"
    :placeholder="
      en ? 'Find a chapter, tool or file' : '检索章节、工具或文件名'
    "
  />
  <article
    v-for="(r, i) in lessons"
    :key="i"
    :id="'lab' + (i + 1)"
    class="lab"
    v-show="
      (chapters[i].join(' ') + r.join(' ') + files[i].join(' '))
        .toLowerCase()
        .includes(query.toLowerCase().trim()) || String(i + 1) === query
    "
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
    <p>
      <b>{{ en ? 'Check · ' : '验收 · ' }}</b
      >{{ r[en ? 7 : 6] }}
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
