import { useMemo, useState } from 'react';
import { Bug, FileCode2, ListChecks, Network, TerminalSquare } from 'lucide-react';
import {
  SAMPLE_FILES,
  SAMPLE_LOG,
  buildReport,
  formatMarkdownReport,
  type FileNode,
  type RunLog,
} from './devAgent';
import './style.css';

function parseJsonInput<T>(text: string, fallback: T): { value: T; error: string } {
  try {
    return { value: JSON.parse(text) as T, error: '' };
  } catch (error) {
    return { value: fallback, error: error instanceof Error ? error.message : String(error) };
  }
}

export default function App() {
  const [filesText, setFilesText] = useState(() => JSON.stringify(SAMPLE_FILES, null, 2));
  const [logText, setLogText] = useState(() => JSON.stringify(SAMPLE_LOG, null, 2));

  const parsedFiles = useMemo(() => parseJsonInput<FileNode[]>(filesText, SAMPLE_FILES), [filesText]);
  const parsedLog = useMemo(() => parseJsonInput<RunLog>(logText, SAMPLE_LOG), [logText]);
  const report = useMemo(() => buildReport(parsedFiles.value, parsedLog.value), [parsedFiles.value, parsedLog.value]);
  const markdown = useMemo(() => formatMarkdownReport(report, parsedLog.value), [report, parsedLog.value]);

  return (
    <main className="page">
      <section className="hero panel">
        <div className="hero-title">
          <TerminalSquare size={32} />
          <div>
            <p className="sub">代码调试与项目开发 Agent</p>
            <h1>DevAgent Debug Console</h1>
          </div>
        </div>
        <p className="hero-text">
          本项目面向学生项目开发、课程设计、竞赛项目和毕业设计调试场景，提供“项目扫描、依赖分析、报错解析、修复建议、报告生成”的 AI 驱动架构演示。
        </p>
      </section>

      <section className="grid two">
        <div className="panel">
          <div className="panel-title">
            <FileCode2 size={20} />
            <h2>项目文件输入</h2>
          </div>
          <p className="hint">输入 FileNode[]，每个文件包含 path 和 content。</p>
          {parsedFiles.error ? <p className="error">JSON 解析失败：{parsedFiles.error}</p> : null}
          <textarea value={filesText} onChange={(event) => setFilesText(event.target.value)} />
        </div>

        <div className="panel">
          <div className="panel-title">
            <Bug size={20} />
            <h2>运行日志输入</h2>
          </div>
          <p className="hint">输入 RunLog，包含 command、stdout、stderr、exitCode。</p>
          {parsedLog.error ? <p className="error">JSON 解析失败：{parsedLog.error}</p> : null}
          <textarea value={logText} onChange={(event) => setLogText(event.target.value)} />
        </div>
      </section>

      <section className="grid three">
        <div className="panel stat">
          <h2>技术栈识别</h2>
          <div className="chips">
            {report.techStack.length ? report.techStack.map((item) => <span key={item}>{item}</span>) : <span>未识别</span>}
          </div>
        </div>
        <div className="panel stat">
          <h2>入口文件</h2>
          <ul>{report.entryFiles.length ? report.entryFiles.map((item) => <li key={item}>{item}</li>) : <li>未识别</li>}</ul>
        </div>
        <div className="panel stat">
          <h2>依赖配置</h2>
          <ul>{report.dependencyFiles.length ? report.dependencyFiles.map((item) => <li key={item}>{item}</li>) : <li>未识别</li>}</ul>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <Network size={20} />
          <h2>核心逻辑流</h2>
        </div>
        <ol className="flow">
          {report.logicFlow.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <div className="panel-title">
          <Bug size={20} />
          <h2>报错定位</h2>
        </div>
        <div className="cards">
          {report.errors.length ? (
            report.errors.map((error, index) => (
              <article className="error-card" key={`${error.type}-${index}`}>
                <div className="row">
                  <h3>{error.type}</h3>
                  <span>{error.severity}</span>
                </div>
                <p>{error.message}</p>
                <pre>{error.evidence}</pre>
                <ul>
                  {error.suggestions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))
          ) : (
            <p className="hint">未检测到明确报错。</p>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <ListChecks size={20} />
          <h2>修复建议</h2>
        </div>
        <ol className="suggestions">
          {report.suggestions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h2>Markdown 调试报告</h2>
        <pre className="report">{markdown}</pre>
      </section>
    </main>
  );
}
