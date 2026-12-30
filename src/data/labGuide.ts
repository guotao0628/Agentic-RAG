export const examples: Record<number, [string, string, string]> = {
  2: [
    '查询周六开馆时间，再移除证据 B。对比可引用回答与证据不足。',
    'Ask for Saturday hours before and after removing B. Compare the citation with an abstention.',
    '09:00 [B] -> unknown',
  ],
  8: [
    '对 ACB、BCA 两组排序做倒数排名融合，常数取 60。A、B 同分。两次都排第二的目标 C 反而排到了第三。',
    'Fuse ACB and BCA with reciprocal rank fusion and a constant of 60. A and B tie. C drops from second in each list to third.',
    'RRF A = B > C | target C rank 3',
  ],
  12: [
    '限制为两次园区查询。分别给出完整信息、缺少乙园信息的两组输入，比较停止原因。',
    'Limit park lookups to two calls. Compare complete evidence with a missing second result.',
    '2 calls, open | 2 calls, unknown',
  ],
  15: [
    '对同一范围内的候选分别测试周一改写、周二新问题与满 60 秒的过期记录。',
    'Compare a Monday paraphrase, Tuesday query and expired entry after 60 seconds.',
    'reuse / refetch / expired',
  ],
  19: [
    '把公斤修订为克后倒序召回两条事件。比较取最后一条与按版本号裁决的差别。',
    'Retrieve two unit preferences in reverse order. Compare the final hit against the latest revision.',
    'last hit kg | latest revision g',
  ],
};
export const tools: Record<number, [string, string, string]> = {
  2: [
    'Python 3.11.13 · langchain 1.1.0 · chromadb 1.3.5 · langchain-openai 1.1.0',
    '加载网页后切块、嵌入、检索再回答。需要网络及 OpenAI 配置。无候选时先检查网页正文与索引条数。',
    'Load the web page, split, embed, retrieve and answer. Check network and OpenAI settings. For empty results inspect page text and index size.',
  ],
  8: [
    'Python 3.11.6 · sentence-transformers 5.1.2 · rank_bm25 0.2.2 · PyPDF2 3.0.1',
    '按 8-1、8-2、8-3 运行。先准备嵌入模型，再核对 PDF 路径和 OpenAI 配置。排序异常时比较各检索器的候选编号。',
    'Run 8-1 through 8-3 in order. Prepare model weights and verify PDF paths and OpenAI settings. Compare candidate IDs if ranks diverge.',
  ],
  12: [
    'Python 3.11.14 · langgraph 1.0.4 · langchain-tavily 0.2.13',
    '配置 OpenAI、Tavily，再初始化工具、运行图、检查终止状态。工具异常时先区分检索失败和模型错误。',
    'Configure OpenAI and Tavily, initialize tools and inspect graph termination. Isolate search errors from model failures.',
  ],
  13: [
    'Protégé · FinancialOntology.ttl',
    '在 Protégé 中打开 Turtle 文件，先看类层次，再检查属性和实例。缺少导入时核对引用位置。此步骤无需模型。',
    'Open the Turtle file in Protégé. Check classes, properties and instances. Verify import paths if missing. No model required.',
  ],
  14: [
    'Python 3.11.14 · rdflib 7.5.0 · faiss-cpu 1.13.1 · Neo4j',
    '先检查 Neo4j 连接和 OpenAI 设置，再导入图并查一跳、两跳。无结果时先核对关系方向和节点数。',
    'Check Neo4j connectivity and OpenAI settings, import the graph and compare one and two hops. Check direction and node counts.',
  ],
  15: [
    'Python 3.10.19 · chromadb 1.3.5 · sentence-transformers 5.1.2',
    '准备模型与缓存库。先冷查询，再改写并重查。核对 OpenAI 配置。每次都未命中时检查阈值、集合及模型版本。',
    'Prepare the model and store, then compare cold and paraphrased queries. Check OpenAI settings, threshold, collection and encoder version.',
  ],
  19: [
    'Python 3.11.13 (19-1) / 3.11.12 (bonus) · langgraph 1.0.4 · langmem 0.0.30',
    '保留整个章节目录，先运行 19-1 再做附加实验。核对 OpenAI、Tavily 设置。找不到 coala_agent 时检查内核工作目录。',
    'Keep the entire chapter folder. Run 19-1 before the bonus. Check OpenAI and Tavily settings. If coala_agent is missing, check the kernel directory.',
  ],
};
