export const papers = [
  [
    '2610.30755',
    'Is Complex Agentic Memory Always Needed? Naive RAG Is Stronger Than We Thought',
    17,
    '用原始对话检索作对照，检查更复杂的记忆操作究竟增加了什么。',
    'Use raw conversation retrieval as a baseline to isolate the value of extra memory operations.',
  ],
  [
    '2606.29914',
    'MemDelta: Controlled Baselines and Hidden Confounds in Agent Memory Evaluation',
    9,
    '评估记忆模块时，怎样固定语言模型、嵌入与检索管道？',
    'How can you hold models, embeddings and retrieval constant in memory evaluations?',
  ],
  [
    '2602.22769',
    'AMA-Bench: Evaluating Long-Horizon Memory for Agentic Applications',
    19,
    '比较对话记录和智能体与环境的交互轨迹，思考二者需要哪些不同的测评。',
    'Compare tests based on dialogue with those grounded in agent–environment interactions.',
  ],
  [
    '2501.09136',
    'Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG',
    12,
    '从综述中的架构出发，梳理检索决策可以放在哪些步骤。',
    'Use the survey to locate retrieval decisions in different architectures.',
  ],
] as const;
