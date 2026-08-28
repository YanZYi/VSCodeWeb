/**
 * GitLens Extension - Line blame annotations
 */

export interface LineBlame {
  line: number;
  author: string;
  email: string;
  date: string;
  message: string;
  hash: string;
}

const AUTHORS = [
  { name: 'You', email: 'developer@example.com' },
  { name: 'John Doe', email: 'john.doe@company.com' },
  { name: 'Jane Smith', email: 'jane.smith@company.com' },
  { name: 'Bob Johnson', email: 'bob.j@company.com' },
  { name: 'Alice Williams', email: 'alice.w@company.com' },
  { name: 'Charlie Brown', email: 'charlie.b@company.com' },
];

const MESSAGES = [
  'feat: initial setup',
  'feat: add routing',
  'fix: counter bug',
  'refactor: extract components',
  'feat: add theme support',
  'fix: styling issues',
  'chore: update dependencies',
  'feat: implement file explorer',
  'fix: resolve merge conflict',
  'docs: update README',
  'test: add unit tests',
  'feat: add keyboard shortcuts',
  'fix: memory leak in useEffect',
  'style: format with prettier',
  'feat: add sidebar panels',
];

const DATES = [
  '2 hours ago',
  '3 hours ago',
  '5 hours ago',
  '1 day ago',
  '2 days ago',
  '3 days ago',
  '4 days ago',
  '1 week ago',
  '2 weeks ago',
  '3 weeks ago',
  '1 month ago',
  '2 months ago',
];

// Deterministic pseudo-random based on string hash
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash);
}

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Get blame info for a specific line in a file
 */
export function getLineBlame(filePath: string, lineNumber: number): LineBlame {
  const seed = hashString(`${filePath}:${lineNumber}`);
  const rand = seededRandom(seed);

  const authorIdx = Math.floor(rand() * AUTHORS.length);
  const messageIdx = Math.floor(rand() * MESSAGES.length);
  const dateIdx = Math.floor(rand() * DATES.length);
  const hash = Math.random().toString(36).substring(2, 9);

  // For recent lines, bias toward "You"
  const isRecent = lineNumber <= 5 || rand() > 0.7;
  const author = isRecent ? AUTHORS[0] : AUTHORS[authorIdx];
  const date = isRecent ? DATES[Math.floor(rand() * 3)] : DATES[dateIdx];

  return {
    line: lineNumber,
    author: author.name,
    email: author.email,
    date,
    message: MESSAGES[messageIdx],
    hash,
  };
}

/**
 * Get blame annotations for all lines of a file
 */
export function getFileBlame(filePath: string, lineCount: number): LineBlame[] {
  const blame: LineBlame[] = [];
  for (let i = 1; i <= lineCount; i++) {
    blame.push(getLineBlame(filePath, i));
  }
  return blame;
}

/**
 * Create Monaco inline decorations for GitLens blame annotations
 */
export function createBlameDecorations(
  blame: LineBlame[],
  monacoInstance: any
): any[] {
  return blame.map((b) => ({
    range: new monacoInstance.Range(b.line, 1000, b.line, 1000),
    options: {
      after: {
        content: `  ${b.author}, ${b.date} \u2022 ${b.message}`,
        inlineClassName: 'git-blame-annotation',
      },
    },
  }));
}

/**
 * Get CSS class for GitLens blame annotations
 */
export function getGitLensCSS(): string {
  return `
    .git-blame-annotation {
      color: #6E6E6E !important;
      font-size: 10px !important;
      font-style: italic !important;
      margin-left: 24px !important;
      pointer-events: auto !important;
    }
  `;
}
