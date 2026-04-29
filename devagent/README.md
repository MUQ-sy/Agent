# DevAgent Debug Console

## 一、项目简介

DevAgent Debug Console 是一个面向学生项目开发、课程设计、毕业设计和竞赛项目的代码调试与项目分析 Agent 示例项目。它不是单纯的聊天问答工具，而是将项目开发中常见的“看目录、查依赖、读报错、定位入口、给修改建议、生成调试报告”等步骤拆成多个 Agent 模块，形成一个可复盘、可扩展的 AI 驱动调试流程。

当前版本采用 React + TypeScript + Vite 实现前端演示界面，核心分析逻辑位于 `src/devAgent.ts`。用户可以在页面中输入项目文件快照和运行日志，系统会自动识别技术栈、入口文件、依赖配置、报错类型，并生成修复建议和 Markdown 调试报告。

---

## 二、项目解决的核心痛点

### 1. 新手项目调试缺少清晰流程

很多学生在运行课程设计、毕业设计或竞赛项目时，遇到报错后往往只看最后一行错误，缺少系统排查思路。实际问题可能来自入口文件错误、依赖缺失、路径不一致、语法错误、环境版本不兼容或 GUI 回调逻辑混乱。DevAgent 将调试过程标准化为“先看项目结构，再看依赖，再看运行日志，最后给修复建议”的流程，降低排查难度。

### 2. 项目结构和运行入口不清晰

在多人协作或下载他人代码时，经常不知道应该运行哪个文件，例如 `main.py`、`app.py`、`index.tsx`、`App.tsx`、`Main.java` 等。DevAgent 会根据文件名、扩展名和代码特征识别疑似入口文件，帮助用户快速找到应该重点检查的位置。

### 3. 依赖配置与运行环境容易混乱

Python、前端、Java/Maven 等项目都依赖特定配置文件。初学者常见问题包括没有执行 `npm install`、Python 虚拟环境选错、`requirements.txt` 未安装、依赖版本冲突等。DevAgent 会识别 `package.json`、`requirements.txt`、`pyproject.toml`、`pom.xml` 等文件，并结合报错给出环境层面的建议。

### 4. 报错信息长，难以提炼关键原因

真实项目的运行日志往往很长，新手容易被大量堆栈信息干扰。DevAgent 会从 stdout/stderr 中抽取关键错误类型，例如 TSX/JSX 语法错误、模块缺失、Python 模块缺失、文件不存在等，并把报错证据和可执行建议整理出来。

### 5. 调试过程难以沉淀为文档

很多项目调试完以后没有记录，后续换电脑、换环境或答辩时无法说明问题如何解决。DevAgent 会自动生成 Markdown 调试报告，便于放入项目文档、课程报告或竞赛开发记录中。

---

## 三、核心逻辑流

本项目包含多 Agent 协作思想，当前版本以规则推理为主，后续可以接入大模型 API 形成更完整的智能 Agent。

### 1. 项目扫描 Agent

输入项目文件列表后，系统首先扫描文件路径、扩展名和代码内容，识别项目类型和关键文件。比如：

- `.tsx`、`.jsx` 文件用于判断 React 项目；
- `package.json` 用于判断前端依赖配置；
- `requirements.txt`、`pyproject.toml` 用于判断 Python 项目依赖；
- `pom.xml` 用于判断 Java/Maven 项目；
- `index.tsx`、`main.py`、`app.py`、`Main.java` 等用于判断入口文件。

### 2. 依赖分析 Agent

依赖分析 Agent 根据配置文件判断项目运行前需要准备的环境。例如前端项目需要关注 `scripts`、`dependencies` 和 `devDependencies`；Python 项目需要关注虚拟环境和依赖安装；Java 项目需要关注 Maven 和 JDK 版本。

当前演示版主要完成依赖文件识别和基础建议，后续可以继续扩展为完整版本解析。

### 3. 报错解析 Agent

报错解析 Agent 会读取运行日志中的 stdout 和 stderr，使用规则匹配常见错误类型。例如：

- `SyntaxError: /index.tsx: Unexpected token (2:0)`：通常表示 TSX/JSX 语法结构错误；
- `Cannot find module`：通常表示前端依赖或路径缺失；
- `ModuleNotFoundError: No module named ...`：通常表示 Python 环境缺少模块；
- `FileNotFoundError`：通常表示数据集、模型权重或配置文件路径错误。

### 4. 修复建议 Agent

修复建议 Agent 会综合技术栈、入口文件、依赖文件和报错类型，给出优先级更高的处理建议。例如当前错误是 `/index.tsx Unexpected token`，系统会判断这不是依赖问题，而是 TSX/JSX 语法结构问题，因此建议优先检查 JSX 是否裸写在组件外部、是否缺少闭合标签、入口文件是否正确使用 `createRoot(...).render(<App />)`。

### 5. 报告生成 Agent

报告生成 Agent 会把扫描结果、报错证据、修复建议和核心逻辑流汇总成 Markdown 报告。该报告可以用于项目记录、作业报告、竞赛文档或后续复盘。

---

## 四、是否包含长链推理与多 Agent 协作

### 1. 长链推理

本项目包含简化版长链推理流程。它不是只根据单条报错给出答案，而是按照以下链路逐步推断：

```text
文件结构 → 技术栈 → 入口文件 → 依赖配置 → 运行日志 → 错误类型 → 根因判断 → 修复建议 → Markdown 报告
```

这种链式结构可以避免只看错误最后一行导致误判。例如同样是运行失败，可能是依赖没有安装，也可能是入口文件语法不合法。系统会结合项目结构和错误证据综合判断。

### 2. 多 Agent 协作

当前版本包含以下逻辑 Agent：

| Agent 名称 | 作用 |
|---|---|
| 项目扫描 Agent | 识别文件类型、入口文件、技术栈 |
| 依赖分析 Agent | 识别依赖配置文件和环境准备方向 |
| 报错解析 Agent | 从日志中抽取错误类型、位置和证据 |
| 修复建议 Agent | 结合上下文输出修改建议 |
| 报告生成 Agent | 生成结构化 Markdown 调试报告 |

目前这些 Agent 以 TypeScript 函数模块的形式实现，属于轻量级多 Agent 架构。后续可以接入 OpenAI-compatible API，使修复建议 Agent 具备更强的代码理解和补丁生成能力。

---

## 五、技术架构

```text
DevAgent Debug Console
├── React 前端界面
│   ├── 项目文件输入
│   ├── 运行日志输入
│   ├── 技术栈展示
│   ├── 报错定位展示
│   └── Markdown 报告展示
│
├── TypeScript 核心逻辑
│   ├── detectLanguage()
│   ├── detectMarkers()
│   ├── detectTechStack()
│   ├── parseErrors()
│   ├── buildReport()
│   └── formatMarkdownReport()
│
└── Vitest 测试
    ├── 技术栈识别测试
    ├── 入口文件识别测试
    ├── 报错解析测试
    └── 报告生成测试
```

---

## 六、运行方式

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发环境

```bash
npm run dev
```

### 3. 运行测试

```bash
npm test
```

### 4. 打包构建

```bash
npm run build
```

---

## 七、项目文件说明

```text
devagent_project
├── package.json              # 项目依赖与脚本
├── index.html                # Vite 页面入口
├── tsconfig.json             # TypeScript 配置
├── vite.config.ts            # Vite 配置
├── README.md                 # 项目说明
└── src
    ├── main.tsx              # React 挂载入口
    ├── App.tsx               # 前端交互界面
    ├── devAgent.ts           # Agent 核心分析逻辑
    ├── devAgent.test.ts      # 单元测试
    └── style.css             # 页面样式
```

---

## 八、后续可扩展方向

1. 接入大模型 API，根据真实项目代码生成更具体的修复补丁。
2. 支持上传压缩包并自动读取目录结构。
3. 增加 Python、Java、MATLAB、Hadoop、深度学习项目的专用错误规则库。
4. 将调试报告导出为 Word 或 PDF，便于提交课程设计和竞赛材料。
5. 增加多轮任务记忆，让 Agent 记录每次修改前后的报错变化。
