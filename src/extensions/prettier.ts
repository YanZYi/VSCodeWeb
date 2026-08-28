/**
 * Prettier Extension - Simulated code formatting
 */

const SUPPORTED_LANGUAGES = [
  'javascript',
  'typescript',
  'javascriptreact',
  'typescriptreact',
  'json',
  'css',
  'scss',
  'html',
  'markdown',
  'yaml',
  'plaintext',
];

export function isPrettierSupported(language: string): boolean {
  return SUPPORTED_LANGUAGES.includes(language);
}

/**
 * Simple code formatter that mimics Prettier behavior
 */
export function formatWithPrettier(code: string, language: string): string {
  if (!code.trim()) return code;

  switch (language) {
    case 'json':
      return formatJSON(code);
    case 'css':
    case 'scss':
      return formatCSS(code);
    case 'html':
      return formatHTML(code);
    case 'javascript':
    case 'typescript':
    case 'javascriptreact':
    case 'typescriptreact':
      return formatJavaScript(code);
    default:
      return formatGeneric(code);
  }
}

function formatJSON(code: string): string {
  try {
    const parsed = JSON.parse(code);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return formatGeneric(code);
  }
}

function formatCSS(code: string): string {
  return code
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/\s*\}\s*/g, '\n}\n')
    .replace(/\s*;\s*/g, ';\n  ')
    .replace(/\n\s*\n\s*/g, '\n  ')
    .trim();
}

function formatHTML(code: string): string {
  let indent = 0;
  const indentStr = '  ';
  const lines = code
    .replace(/>\s*</g, '>\n<')
    .replace(/\s+/g, ' ')
    .split('\n');

  const result: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('</')) indent = Math.max(0, indent - 1);
    result.push(indentStr.repeat(indent) + trimmed);
    if (trimmed.match(/<[a-zA-Z][^/>]*[^/]>$/)) indent++;
    if (trimmed.endsWith('/>')) indent = Math.max(0, indent - 1);
  }

  return result.join('\n');
}

function formatJavaScript(code: string): string {
  let formatted = code;

  // Normalize line endings
  formatted = formatted.replace(/\r\n/g, '\n');

  // Add semicolons at end of statements (simple heuristic)
  formatted = formatted.replace(/([^;{}\s\n])(\n)/g, (match, char) => {
    if (char === ')' || char === ']' || char === '"' || char === "'" || char === '`' ||
        /[a-zA-Z0-9_$]/.test(char)) {
      return char + ';\n';
    }
    return match;
  });

  // Fix spacing around operators
  formatted = formatted.replace(/\s*([=+\-*/<>!&|])\s*/g, ' $1 ');
  formatted = formatted.replace(/\s*([=+\-*/<>!&|])\s*\s*([=+\-*/<>!&|])\s*/g, ' $1$2 ');
  formatted = formatted.replace(/\s*===\s*/g, ' === ');
  formatted = formatted.replace(/\s*!==\s*/g, ' !== ');
  formatted = formatted.replace(/\s*=>\s*/g, ' => ');
  formatted = formatted.replace(/\s*\+\+\s*/g, '++');
  formatted = formatted.replace(/\s*--\s*/g, '--');

  // Fix spacing after commas
  formatted = formatted.replace(/,\s*/g, ', ');

  // Fix spacing after colons in objects
  formatted = formatted.replace(/:\s*/g, ': ');

  // Fix spacing after semicolons (for loops)
  formatted = formatted.replace(/;\s*/g, '; ');

  // Fix multiple spaces
  formatted = formatted.replace(/  +/g, ' ');

  // Ensure opening braces have space before them
  formatted = formatted.replace(/\)\s*\{/g, ') {');

  // Ensure closing braces are on their own line
  formatted = formatted.replace(/\}\s*(else|catch|finally)\b/g, '} $1');
  formatted = formatted.replace(/\}\s*\}/g, '}\n}');

  // Fix indentation
  const lines = formatted.split('\n');
  const result: string[] = [];
  let currentIndent = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      result.push('');
      continue;
    }

    if (trimmed.startsWith('}') || trimmed.startsWith(']') || trimmed.startsWith(')')) {
      currentIndent = Math.max(0, currentIndent - 1);
    }

    result.push('  '.repeat(currentIndent) + trimmed);

    const openCount = (trimmed.match(/[\{\(\[]/g) || []).length;
    const closeCount = (trimmed.match(/[\}\)\]]/g) || []).length;
    if (openCount > closeCount) {
      currentIndent++;
    } else if (closeCount > openCount) {
      currentIndent = Math.max(0, currentIndent - 1);
    }
  }

  // Remove empty lines at start and end
  while (result.length > 0 && result[0] === '') result.shift();
  while (result.length > 0 && result[result.length - 1] === '') result.pop();

  return result.join('\n');
}

function formatGeneric(code: string): string {
  const lines = code.split('\n').map((l) => l.trim());
  let indent = 0;
  const result: string[] = [];

  for (const line of lines) {
    if (!line) {
      result.push('');
      continue;
    }
    if (line.startsWith('}')) indent = Math.max(0, indent - 1);
    result.push('  '.repeat(indent) + line);
    if (line.endsWith('{')) indent++;
    if (line.endsWith('}')) indent = Math.max(0, indent - 1);
  }

  return result.join('\n');
}
