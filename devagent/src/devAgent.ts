export type FileNode = {
  path: string;
  content: string;
};

export type RunLog = {
  command: string;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
};

export type FileInsight = {
  path: string;
  language: string;
  markers: string[];
  size: number;
};

export type ErrorInsight = {
  type: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  evidence: string;
  suggestions: string[];
};

export type AgentReport = {
  techStack: string[];
  entryFiles: string[];
  dependencyFiles: string[];
  files: FileInsight[];
  errors: ErrorInsight[];
  suggestions: string[];
  logicFlow: string[];
};

export const SAMPLE_FILES: FileNode[] = [
  {
    path: 'package.json',
    content: JSON.stringify(
      {
        scripts: {
          dev: 'vite --host 0.0.0.0',
          build: 'tsc && vite build',
          test: 'vitest run',
        },
        dependencies: {
          '@vitejs/plugin-react': 'latest',
          vite: 'latest',
          react: 'latest',
          'react-dom': 'latest',
        },
        devDependencies: {
          typescript: 'latest',
          vitest: 'latest',
        },
      },
      null,
      2,
    ),
  },
  {
    path: 'src/index.tsx',
    content:
      "import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);",
  },
  {
    path: 'src/App.tsx',
    content: `export default function App() {\n  return <div>Dev Agent</div>;\n}`,
  },
];

export const SAMPLE_LOG: RunLog = {
  command: 'npm run dev',
  stderr:
    "SyntaxError: /index.tsx: Unexpected token (2:0)\n  1 | import React from 'react'\n> 2 | <div>bad jsx outside component</div>\n    | ^",
  exitCode: 1,
};

const DEPENDENCY_FILES = new Set([
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'environment.yml',
  'environment.yaml',
  'pom.xml',
  'build.gradle',
]);

const ENTRY_FILE_NAMES = new Set([
  'index.tsx',
  'index.ts',
  'main.tsx',
  'main.ts',
  'App.tsx',
  'main.py',
  'app.py',
  'run.py',
  'Main.java',
]);

export function basename(path: string): string {
  const parts = path.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || path;
}

export function extension(path: string): string {
  const name = basename(path);
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index).toLowerCase() : '';
}

export function detectLanguage(path: string): string {
  const ext = extension(path);
  const map: Record<string, string> = {
    '.tsx': 'React TSX',
    '.ts': 'TypeScript',
    '.jsx': 'React JSX',
    '.js': 'JavaScript',
    '.py': 'Python',
    '.java': 'Java',
    '.m': 'MATLAB',
    '.json': 'JSON',
    '.xml': 'XML',
    '.md': 'Markdown',
  };
  return map[ext] ?? 'Text/Config';
}

export function detectMarkers(file: FileNode): string[] {
  const name = basename(file.path);
  const lower = file.content.toLowerCase();
  const markers: string[] = [];

  if (DEPENDENCY_FILES.has(name)) markers.push('依赖配置');
  if (ENTRY_FILE_NAMES.has(name)) markers.push('疑似入口');
  if (lower.includes('react')) markers.push('React');
  if (lower.includes('vite')) markers.push('Vite');
  if (lower.includes('createroot')) markers.push('React 挂载入口');
  if (lower.includes('argparse')) markers.push('命令行参数');
  if (lower.includes('pyside6') || lower.includes('pyqt')) markers.push('Qt GUI');
  if (lower.includes('torch')) markers.push('PyTorch');
  if (lower.includes('tensorflow') || lower.includes('keras')) markers.push('TensorFlow/Keras');

  return Array.from(new Set(markers));
}

export function detectTechStack(files: FileNode[]): string[] {
  const joined = files.map((file) => `${file.path}\n${file.content}`).join('\n').toLowerCase();
  const stack = new Set<string>();

  if (files.some((file) => ['.tsx', '.jsx'].includes(extension(file.path)))) stack.add('React');
  if (files.some((file) => ['.ts', '.tsx'].includes(extension(file.path)))) stack.add('TypeScript');
  if (joined.includes('vite')) stack.add('Vite');
  if (files.some((file) => extension(file.path) === '.py')) stack.add('Python');
  if (files.some((file) => extension(file.path) === '.java')) stack.add('Java');
  if (joined.includes('pyside6') || joined.includes('pyqt')) stack.add('Qt GUI');
  if (joined.includes('torch')) stack.add('PyTorch');
  if (joined.includes('tensorflow') || joined.includes('keras')) stack.add('TensorFlow/Keras');

  return Array.from(stack).sort();
}

export function parseErrors(log: RunLog): ErrorInsight[] {
  const text = [log.stdout ?? '', log.stderr ?? ''].join('\n');
  const errors: ErrorInsight[] = [];

  const tsxSyntaxMatch = text.match(
    /SyntaxError:\s*(.*?\.(?:tsx|ts|jsx|js)):\s*Unexpected token\s*\((\d+):(\d+)\)/i,
  );
  if (tsxSyntaxMatch) {
    errors.push({
      type: 'TSX/JSX SyntaxError',
      severity: 'high',
      message: `${tsxSyntaxMatch[1]} 第 ${tsxSyntaxMatch[2]} 行第 ${tsxSyntaxMatch[3]} 列附近存在非法 TSX/JSX 语法。`,
      evidence: tsxSyntaxMatch[0],
      suggestions: [
        '检查报错行附近是否把 JSX 标签直接写在函数或 render 外部。',
        '确认组件文件使用 .tsx 扩展名，并且 JSX 被 return 包裹。',
        '检查上一行是否缺少分号、括号、引号或闭合标签。',
        "如果是 React 入口文件，应使用 createRoot(...).render(<App />)，不要把 HTML/JSX 裸写在顶层。",
      ],
    });
  }

  const moduleMatch = text.match(/Cannot find module ['\"]([^'\"]+)['\"]/i);
  if (moduleMatch) {
    errors.push({
      type: 'ModuleNotFoundError',
      severity: 'high',
      message: `缺少模块：${moduleMatch[1]}`,
      evidence: moduleMatch[0],
      suggestions: [
        '先运行 npm install 安装依赖。',
        `如果该模块确实需要，请运行 npm install ${moduleMatch[1]}。`,
        '检查 import 路径大小写是否和文件名完全一致。',
      ],
    });
  }

  const pythonMissing = text.match(/ModuleNotFoundError:\s*No module named ['\"]([^'\"]+)['\"]/i);
  if (pythonMissing) {
    errors.push({
      type: 'Python ModuleNotFoundError',
      severity: 'high',
      message: `Python 缺少模块：${pythonMissing[1]}`,
      evidence: pythonMissing[0],
      suggestions: [
        '确认当前终端和 IDE 使用的是同一个 Python 虚拟环境。',
        `尝试执行 python -m pip install ${pythonMissing[1]}。`,
        '如果项目有 requirements.txt，优先执行 python -m pip install -r requirements.txt。',
      ],
    });
  }

  const fileMissing = text.match(/FileNotFoundError:\s*(.*)/i);
  if (fileMissing) {
    errors.push({
      type: 'FileNotFoundError',
      severity: 'high',
      message: fileMissing[1],
      evidence: fileMissing[0],
      suggestions: [
        '检查数据集、模型权重或配置文件是否放在代码预期位置。',
        '相对路径容易受运行目录影响，建议使用项目根目录拼接绝对路径。',
        '在读取文件前打印当前工作目录和目标路径。',
      ],
    });
  }

  if (errors.length === 0 && /SyntaxError/i.test(text)) {
    errors.push({
      type: 'SyntaxError',
      severity: 'high',
      message: '检测到语法错误，但未匹配到具体文件位置。',
      evidence: text.slice(0, 500),
      suggestions: [
        '从报错栈最后一段开始看，优先定位第一个属于自己项目的文件。',
        '检查报错行及上一行是否存在括号、引号、标签未闭合。',
      ],
    });
  }

  return errors;
}

export function buildReport(files: FileNode[], log: RunLog): AgentReport {
  const insights: FileInsight[] = files.map((file) => ({
    path: file.path,
    language: detectLanguage(file.path),
    markers: detectMarkers(file),
    size: file.content.length,
  }));

  const entryFiles = insights
    .filter((file) => file.markers.includes('疑似入口') || file.markers.includes('React 挂载入口'))
    .map((file) => file.path);

  const dependencyFiles = insights
    .filter((file) => file.markers.includes('依赖配置'))
    .map((file) => file.path);

  const errors = parseErrors(log);
  const suggestions = buildSuggestions(files, log, errors, entryFiles, dependencyFiles);

  return {
    techStack: detectTechStack(files),
    entryFiles,
    dependencyFiles,
    files: insights,
    errors,
    suggestions,
    logicFlow: [
      '项目扫描 Agent：读取文件名、扩展名、配置文件和关键代码片段，识别项目结构。',
      '依赖分析 Agent：分析 package.json、requirements.txt、pom.xml 等依赖入口。',
      '报错解析 Agent：从 stdout/stderr 中抽取错误类型、文件位置和证据片段。',
      '修复建议 Agent：结合技术栈、入口文件、依赖和报错类型输出优先级建议。',
      '报告生成 Agent：将扫描结果、错误证据和修复步骤整理为可复盘的 Markdown 报告。',
    ],
  };
}

export function buildSuggestions(
  files: FileNode[],
  log: RunLog,
  errors: ErrorInsight[],
  entryFiles: string[],
  dependencyFiles: string[],
): string[] {
  const suggestions = new Set<string>();

  if (entryFiles.length > 0) {
    suggestions.add(`优先检查入口文件：${entryFiles.slice(0, 3).join('、')}`);
  } else {
    suggestions.add('未识别到入口文件，建议确认项目是否存在 index.tsx、main.tsx、App.tsx 或 main.py。');
  }

  if (dependencyFiles.includes('package.json')) {
    suggestions.add('前端项目先确认 package.json 中 scripts 是否正确，再执行 npm install 和 npm run dev。');
  }

  if (errors.some((error) => error.type.includes('TSX'))) {
    suggestions.add('当前错误重点不是依赖问题，而是 index.tsx 附近的 TSX/JSX 语法结构不合法。');
    suggestions.add("推荐把 React 入口文件写成：createRoot(document.getElementById('root')!).render(<App />)。");
  }

  if ((log.exitCode ?? 0) !== 0) {
    suggestions.add('每次只改一个问题，重新运行同一条命令验证，避免一次改动过多导致新旧错误混在一起。');
  }

  if (files.some((file) => file.path.endsWith('.tsx'))) {
    suggestions.add('TSX 文件中 JSX 必须放在组件函数 return 内，或者作为 render 的参数，不能裸露在模块顶层。');
  }

  return Array.from(suggestions);
}

export function formatMarkdownReport(report: AgentReport, log: RunLog): string {
  const lines: string[] = [];
  lines.push('# DevAgent 调试报告');
  lines.push('');
  lines.push('## 运行命令');
  lines.push(`\`${log.command}\``);
  lines.push('');
  lines.push('## 技术栈');
  lines.push(report.techStack.length ? report.techStack.map((item) => `- ${item}`).join('\n') : '- 未识别');
  lines.push('');
  lines.push('## 核心逻辑流');
  lines.push(report.logicFlow.map((item, index) => `${index + 1}. ${item}`).join('\n'));
  lines.push('');
  lines.push('## 入口文件');
  lines.push(report.entryFiles.length ? report.entryFiles.map((item) => `- ${item}`).join('\n') : '- 未识别');
  lines.push('');
  lines.push('## 报错定位');
  if (report.errors.length === 0) {
    lines.push('- 未检测到明确报错。');
  } else {
    report.errors.forEach((error, index) => {
      lines.push(`### ${index + 1}. ${error.type}`);
      lines.push(`- 严重程度：${error.severity}`);
      lines.push(`- 信息：${error.message}`);
      lines.push(`- 证据：\`${error.evidence}\``);
      lines.push('- 建议：');
      error.suggestions.forEach((suggestion) => lines.push(`  - ${suggestion}`));
    });
  }
  lines.push('');
  lines.push('## 修复建议');
  report.suggestions.forEach((suggestion, index) => lines.push(`${index + 1}. ${suggestion}`));
  return lines.join('\n');
}
