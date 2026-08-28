/**
 * ESLint Extension - Real-time diagnostics with Monaco marker integration
 */

import type { Problem } from '@/types';

export interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
  rule: string;
}

const JS_TS_LANGUAGES = [
  'javascript',
  'typescript',
  'javascriptreact',
  'typescriptreact',
];

export function isESLintSupported(language: string): boolean {
  return JS_TS_LANGUAGES.includes(language);
}

/**
 * Run ESLint-like checks on code and return diagnostics
 */
export function runESLint(code: string, _language: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!code.trim()) return diagnostics;

  const lines = code.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    // Check for == instead of ===
    const doubleEqual = findOccurrences(line, /[^=!]==[^=]/g);
    for (const col of doubleEqual) {
      diagnostics.push({
        severity: 'warning',
        message: "Expected '===' but received '=='. Use strict equality.",
        line: lineNum,
        column: col + 1,
        rule: 'eqeqeq',
      });
    }

    // Check for console.log
    const consoleMatch = findOccurrences(line, /console\.(log|warn|error|info|debug)\s*\(/g);
    for (const col of consoleMatch) {
      diagnostics.push({
        severity: 'warning',
        message: 'Unexpected console statement. Remove before production.',
        line: lineNum,
        column: col + 1,
        rule: 'no-console',
      });
    }

    // Check for var (use let or const instead)
    const varMatch = findOccurrences(line, /\bvar\b/g);
    for (const col of varMatch) {
      diagnostics.push({
        severity: 'warning',
        message: "Unexpected 'var' declaration. Use 'let' or 'const' instead.",
        line: lineNum,
        column: col + 1,
        rule: 'no-var',
      });
    }

    // Check for unused imports (simple heuristic)
    const importMatch = line.match(/import\s+\{?\s*([^{}]+)\}?\s+from/);
    if (importMatch) {
      const importedNames = importMatch[1].split(',').map((s) => s.trim().split(' as ')[0].trim());
      for (const name of importedNames) {
        if (name === 'React' && _language.includes('react')) {
          // React import is needed in JSX files
          continue;
        }
        // Check if name is used elsewhere in the file (excluding the import line)
        const isUsed = lines.some((l, idx) => {
          if (idx === i) return false;
          const regex = new RegExp(`\\b${name}\\b`, 'g');
          return regex.test(l);
        });
        if (!isUsed && name) {
          diagnostics.push({
            severity: 'warning',
            message: `'${name}' is imported but never used.`,
            line: lineNum,
            column: line.indexOf(name) + 1,
            rule: 'no-unused-vars',
          });
        }
      }
    }

    // Check for `any` type usage
    const anyMatch = findOccurrences(line, /:\s*any\b/g);
    for (const col of anyMatch) {
      diagnostics.push({
        severity: 'warning',
        message: "Unexpected 'any' type. Use a more specific type.",
        line: lineNum,
        column: col + 1,
        rule: '@typescript-eslint/no-explicit-any',
      });
    }

    // Check for missing return type on functions
    const fnMatch = line.match(/^(export\s+)?(async\s+)?function\s+\w+\s*\([^)]*\)\s*\{/);
    if (fnMatch && !line.includes(':')) {
      diagnostics.push({
        severity: 'warning',
        message: 'Missing return type on function.',
        line: lineNum,
        column: line.indexOf('function') + 1,
        rule: '@typescript-eslint/explicit-function-return-type',
      });
    }

    // Check for trailing whitespace
    if (line !== line.trimEnd()) {
      diagnostics.push({
        severity: 'error',
        message: 'Trailing whitespace not allowed.',
        line: lineNum,
        column: line.trimEnd().length + 1,
        rule: 'no-trailing-spaces',
      });
    }

    // Check for debugger statement
    const debuggerMatch = line.match(/\bdebugger\b/);
    if (debuggerMatch) {
      diagnostics.push({
        severity: 'error',
        message: "Unexpected 'debugger' statement.",
        line: lineNum,
        column: (debuggerMatch.index || 0) + 1,
        rule: 'no-debugger',
      });
    }
  }

  return diagnostics;
}

/**
 * Convert ESLint diagnostics to Monaco markers
 */
export function diagnosticsToMarkers(
  diagnostics: Diagnostic[]
): any[] {
  return diagnostics.map((d) => ({
    severity:
      d.severity === 'error'
        ? 8
        : 4,
    message: d.message,
    startLineNumber: d.line,
    startColumn: d.column,
    endLineNumber: d.line,
    endColumn: d.column + 20,
    source: 'eslint',
    code: d.rule,
  }));
}

/**
 * Convert ESLint diagnostics to Problems
 */
export function diagnosticsToProblems(
  diagnostics: Diagnostic[],
  filePath: string
): Problem[] {
  return diagnostics.map((d) => ({
    id: `eslint-${filePath}-${d.line}-${d.column}`,
    severity: d.severity,
    message: d.message,
    file: filePath,
    line: d.line,
    column: d.column,
    source: 'eslint',
    code: d.rule,
  }));
}

function findOccurrences(line: string, regex: RegExp): number[] {
  const indices: number[] = [];
  let match: RegExpExecArray | null;
  const localRegex = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g');
  while ((match = localRegex.exec(line)) !== null) {
    indices.push(match.index);
  }
  return indices;
}
