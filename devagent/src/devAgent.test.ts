import { describe, expect, it } from 'vitest';
import {
  SAMPLE_FILES,
  SAMPLE_LOG,
  buildReport,
  detectLanguage,
  detectTechStack,
  formatMarkdownReport,
  parseErrors,
} from './devAgent';

describe('DevAgent core', () => {
  it('detects TSX language', () => {
    expect(detectLanguage('src/index.tsx')).toBe('React TSX');
  });

  it('detects React and TypeScript tech stack', () => {
    const stack = detectTechStack(SAMPLE_FILES);
    expect(stack).toContain('React');
    expect(stack).toContain('TypeScript');
  });

  it('parses /index.tsx unexpected token syntax error', () => {
    const errors = parseErrors(SAMPLE_LOG);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe('TSX/JSX SyntaxError');
    expect(errors[0].severity).toBe('high');
  });

  it('builds report with package.json and src/index.tsx', () => {
    const report = buildReport(SAMPLE_FILES, SAMPLE_LOG);
    expect(report.dependencyFiles).toContain('package.json');
    expect(report.entryFiles).toContain('src/index.tsx');
  });

  it('exports markdown report with logic flow and error position', () => {
    const report = buildReport(SAMPLE_FILES, SAMPLE_LOG);
    const markdown = formatMarkdownReport(report, SAMPLE_LOG);
    expect(markdown).toContain('核心逻辑流');
    expect(markdown).toContain('TSX/JSX SyntaxError');
  });
  it('parses Python missing module error', () => {
    const errors = parseErrors({
      command: 'python main.py',
      stderr: "ModuleNotFoundError: No module named 'numpy'",
      exitCode: 1,
    });
    expect(errors[0].type).toBe('Python ModuleNotFoundError');
    expect(errors[0].message).toContain('numpy');
  });

  it('parses file not found error', () => {
    const errors = parseErrors({
      command: 'python main.py',
      stderr: 'FileNotFoundError: dataset/train not found',
      exitCode: 1,
    });
    expect(errors[0].type).toBe('FileNotFoundError');
  });

});
