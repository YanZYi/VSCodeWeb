import type { FileNode } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export const demoFiles: FileNode[] = [
  {
    id: uuidv4(),
    name: 'workspace',
    path: '/workspace',
    type: 'directory',
    isExpanded: true,
    children: [
      {
        id: uuidv4(),
        name: 'src',
        path: '/workspace/src',
        type: 'directory',
        isExpanded: true,
        children: [
          {
            id: uuidv4(),
            name: 'App.tsx',
            path: '/workspace/src/App.tsx',
            type: 'file',
            language: 'typescript',
            gitStatus: 'modified',
          },
          {
            id: uuidv4(),
            name: 'main.tsx',
            path: '/workspace/src/main.tsx',
            type: 'file',
            language: 'typescript',
          },
          {
            id: uuidv4(),
            name: 'components',
            path: '/workspace/src/components',
            type: 'directory',
            isExpanded: false,
            children: [
              {
                id: uuidv4(),
                name: 'Header.tsx',
                path: '/workspace/src/components/Header.tsx',
                type: 'file',
                language: 'typescript',
              },
              {
                id: uuidv4(),
                name: 'Footer.tsx',
                path: '/workspace/src/components/Footer.tsx',
                type: 'file',
                language: 'typescript',
              },
            ],
          },
          {
            id: uuidv4(),
            name: 'hooks',
            path: '/workspace/src/hooks',
            type: 'directory',
            isExpanded: false,
            children: [
              {
                id: uuidv4(),
                name: 'useCounter.ts',
                path: '/workspace/src/hooks/useCounter.ts',
                type: 'file',
                language: 'typescript',
              },
            ],
          },
          {
            id: uuidv4(),
            name: 'styles',
            path: '/workspace/src/styles',
            type: 'directory',
            isExpanded: false,
            children: [
              {
                id: uuidv4(),
                name: 'global.css',
                path: '/workspace/src/styles/global.css',
                type: 'file',
                language: 'css',
              },
            ],
          },
        ],
      },
      {
        id: uuidv4(),
        name: 'public',
        path: '/workspace/public',
        type: 'directory',
        isExpanded: false,
        children: [
          {
            id: uuidv4(),
            name: 'index.html',
            path: '/workspace/public/index.html',
            type: 'file',
            language: 'html',
          },
        ],
      },
      {
        id: uuidv4(),
        name: 'package.json',
        path: '/workspace/package.json',
        type: 'file',
        language: 'json',
      },
      {
        id: uuidv4(),
        name: 'tsconfig.json',
        path: '/workspace/tsconfig.json',
        type: 'file',
        language: 'json',
      },
      {
        id: uuidv4(),
        name: 'vite.config.ts',
        path: '/workspace/vite.config.ts',
        type: 'file',
        language: 'typescript',
      },
      {
        id: uuidv4(),
        name: 'README.md',
        path: '/workspace/README.md',
        type: 'file',
        language: 'markdown',
        gitStatus: 'modified',
      },
      {
        id: uuidv4(),
        name: '.gitignore',
        path: '/workspace/.gitignore',
        type: 'file',
        language: 'plaintext',
      },
    ],
  },
];

export const fileContents: Record<string, string> = {
  '/workspace/src/App.tsx': `import { useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { useCounter } from './hooks/useCounter';
import './styles/global.css';

function App() {
  const { count, increment, decrement, reset } = useCounter(0);
  const [title, setTitle] = useState('VS Code Web Clone');

  return (
    <div className="app-container">
      <Header title={title} onTitleChange={setTitle} />
      <main className="app-main">
        <h1>Welcome to {title}</h1>
        <p>A faithful recreation of the VS Code editor experience.</p>
        
        <div className="counter-section">
          <h2>Counter Demo</h2>
          <div className="counter-display">
            <span className="count-value">{count}</span>
          </div>
          <div className="counter-actions">
            <button onClick={decrement} className="btn btn-secondary">
              -
            </button>
            <button onClick={reset} className="btn btn-outline">
              Reset
            </button>
            <button onClick={increment} className="btn btn-primary">
              +
            </button>
          </div>
        </div>

        <section className="features">
          <h2>Features</h2>
          <ul>
            <li>Monaco Editor with syntax highlighting</li>
            <li>File explorer with git integration</li>
            <li>Integrated terminal with real commands</li>
            <li>Extensions marketplace</li>
            <li>AI-powered coding assistant</li>
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default App;`,

  '/workspace/src/main.tsx': `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Failed to find root element');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`,

  '/workspace/src/components/Header.tsx': `import { useState, useCallback } from 'react';

interface HeaderProps {
  title: string;
  onTitleChange: (title: string) => void;
}

export function Header({ title, onTitleChange }: HeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(title);

  const handleDoubleClick = useCallback(() => {
    setIsEditing(true);
    setEditValue(title);
  }, [title]);

  const handleSubmit = useCallback(() => {
    onTitleChange(editValue);
    setIsEditing(false);
  }, [editValue, onTitleChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditValue(title);
    }
  }, [handleSubmit, title]);

  return (
    <header className="app-header">
      <div className="header-brand">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M4 4L10 12L4 20V4Z" fill="#007ACC" />
          <path d="M14 4L20 12L14 20V4Z" fill="#007ACC" />
        </svg>
        {isEditing ? (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSubmit}
            onKeyDown={handleKeyDown}
            autoFocus
            className="title-input"
          />
        ) : (
          <h1 onDoubleClick={handleDoubleClick} className="header-title">
            {title}
          </h1>
        )}
      </div>
      <nav className="header-nav">
        <a href="#" className="nav-link">File</a>
        <a href="#" className="nav-link">Edit</a>
        <a href="#" className="nav-link">View</a>
        <a href="#" className="nav-link">Help</a>
      </nav>
    </header>
  );
}`,

  '/workspace/src/components/Footer.tsx': `import { useState } from 'react';

export function Footer() {
  const [version] = useState('1.0.0');
  const [build] = useState('2024.01.15');

  return (
    <footer className="app-footer">
      <div className="footer-left">
        <span className="footer-version">v{version}</span>
        <span className="footer-separator">|</span>
        <span className="footer-build">Build {build}</span>
      </div>
      <div className="footer-right">
        <span className="footer-status">Ready</span>
      </div>
    </footer>
  );
}`,

  '/workspace/src/hooks/useCounter.ts': `import { useState, useCallback } from 'react';

interface UseCounterReturn {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
  setCount: (value: number) => void;
}

export function useCounter(initialValue: number = 0): UseCounterReturn {
  const [count, setCount] = useState(initialValue);

  const increment = useCallback(() => {
    setCount((prev) => prev + 1);
  }, []);

  const decrement = useCallback(() => {
    setCount((prev) => prev - 1);
  }, []);

  const reset = useCallback(() => {
    setCount(initialValue);
  }, [initialValue]);

  return {
    count,
    increment,
    decrement,
    reset,
    setCount,
  };
}`,

  '/workspace/src/styles/global.css': `:root {
  --primary: #007ACC;
  --primary-hover: #1177BB;
  --secondary: #5C5C5C;
  --success: #89D185;
  --warning: #CCA700;
  --error: #F48771;
  --bg-primary: #1E1E1E;
  --bg-secondary: #252526;
  --bg-tertiary: #2D2D30;
  --fg-primary: #D4D4D4;
  --fg-secondary: #858585;
  --border: #454545;
  --radius: 4px;
  --font-mono: 'Cascadia Code', 'SF Mono', Monaco, 'Courier New', monospace;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-sans);
  background: var(--bg-primary);
  color: var(--fg-primary);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--fg-primary);
  cursor: pointer;
  user-select: none;
}

.title-input {
  font-size: 16px;
  font-weight: 600;
  background: var(--bg-primary);
  border: 1px solid var(--primary);
  color: var(--fg-primary);
  padding: 2px 8px;
  border-radius: var(--radius);
  outline: none;
  font-family: inherit;
}

.header-nav {
  display: flex;
  gap: 20px;
}

.nav-link {
  color: var(--fg-secondary);
  text-decoration: none;
  font-size: 13px;
  transition: color 0.15s;
}

.nav-link:hover {
  color: var(--fg-primary);
}

.app-main {
  flex: 1;
  padding: 24px 32px;
  max-width: 960px;
  margin: 0 auto;
  width: 100%;
}

.app-main h1 {
  font-size: 28px;
  margin-bottom: 8px;
  color: var(--fg-primary);
}

.app-main > p {
  color: var(--fg-secondary);
  margin-bottom: 24px;
}

.counter-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  margin-bottom: 24px;
}

.counter-section h2 {
  font-size: 18px;
  margin-bottom: 16px;
}

.counter-display {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  background: var(--bg-primary);
  border-radius: var(--radius);
  margin-bottom: 16px;
}

.count-value {
  font-size: 48px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--primary);
}

.counter-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
}

.btn {
  padding: 8px 20px;
  border-radius: var(--radius);
  border: 1px solid transparent;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}

.btn-primary {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

.btn-primary:hover {
  background: var(--primary-hover);
}

.btn-secondary {
  background: var(--secondary);
  color: white;
  border-color: var(--secondary);
}

.btn-outline {
  background: transparent;
  color: var(--fg-primary);
  border-color: var(--border);
}

.btn-outline:hover {
  background: var(--bg-tertiary);
}

.features {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
}

.features h2 {
  font-size: 18px;
  margin-bottom: 12px;
}

.features ul {
  list-style: none;
  padding: 0;
}

.features li {
  padding: 8px 0;
  padding-left: 20px;
  position: relative;
  color: var(--fg-secondary);
}

.features li::before {
  content: '>';
  position: absolute;
  left: 0;
  color: var(--primary);
  font-family: var(--font-mono);
}

.app-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 20px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--fg-secondary);
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 8px;
}`,

  '/workspace/public/index.html': `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>VS Code Web Clone</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,

  '/workspace/package.json': `{
  "name": "vscode-web-clone",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@eslint/js": "^9.17.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "eslint": "^9.17.0",
    "eslint-plugin-react-hooks": "^5.0.0",
    "eslint-plugin-react-refresh": "^0.4.16",
    "globals": "^15.14.0",
    "typescript": "~5.7.0",
    "vite": "^6.0.0"
  }
}`,

  '/workspace/tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}`,

  '/workspace/vite.config.ts': `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
  },
});`,

  '/workspace/README.md': `# VS Code Web Clone

A faithful, fully interactive recreation of the VS Code editor experience running entirely in the browser.

## Features

- **Monaco Editor** - Full-featured code editor with syntax highlighting, IntelliSense, and multi-cursor support
- **File Explorer** - Navigate your workspace with a tree view, create/rename/delete files
- **Integrated Terminal** - Working terminal with bash commands, npm, and git support
- **Source Control** - Git integration with commit, stage, and diff viewing
- **Extensions** - Browse and install extensions from a mock marketplace
- **AI Assistant** - Claude-powered coding assistant with streaming responses
- **Keyboard Shortcuts** - 30+ keyboard shortcuts matching VS Code
- **Themes** - 5 color themes including Dark+, Light+, Solarized, Monokai, and GitHub
- **IndexedDB Persistence** - All files and settings persist between sessions

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+P | Quick Open |
| Cmd+Shift+P | Command Palette |
| Cmd+B | Toggle Sidebar |
| Cmd+J | Toggle Panel |
| Cmd+N | New File |
| Cmd+S | Save |
| Cmd+W | Close Tab |
| Cmd+Shift+E | Explorer |
| Cmd+Shift+F | Search |
| Cmd+Shift+G | Source Control |
| Cmd+Shift+D | Run & Debug |
| Cmd+Shift+X | Extensions |

## Tech Stack

- React 19 + TypeScript
- Monaco Editor
- Zustand (state management)
- IndexedDB (persistence)
- Tailwind CSS
- Vite

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\``,

  '/workspace/.gitignore': `# Dependencies
node_modules/
.pnp
.pnp.js

# Build
dist/
dist-ssr/
build/
*.tsbuildinfo

# IDE
.vscode/*
!.vscode/extensions.json
.idea/
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# Environment
.env
.env.local
.env.*.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

# OS
.DS_Store
Thumbs.db

# Testing
coverage/

# Misc
*.log
.cache/
`,
};

export function getLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    'tsx': 'typescript',
    'ts': 'typescript',
    'jsx': 'javascript',
    'js': 'javascript',
    'html': 'html',
    'css': 'css',
    'json': 'json',
    'md': 'markdown',
    'py': 'python',
    'go': 'go',
    'rs': 'rust',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'yaml': 'yaml',
    'yml': 'yaml',
    'sql': 'sql',
    'sh': 'shell',
    'bash': 'shell',
    'dockerfile': 'dockerfile',
  };
  return langMap[ext] || 'plaintext';
}

export function getFileIconClass(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const iconMap: Record<string, string> = {
    'tsx': 'codicon-file-code',
    'ts': 'codicon-file-code',
    'jsx': 'codicon-file-code',
    'js': 'codicon-file-code',
    'json': 'codicon-file-json',
    'html': 'codicon-file-html',
    'css': 'codicon-file-css',
    'md': 'codicon-file-text',
    'py': 'codicon-file-code',
    'go': 'codicon-file-code',
    'rs': 'codicon-file-code',
    'java': 'codicon-file-code',
    'cpp': 'codicon-file-code',
    'c': 'codicon-file-code',
  };
  return iconMap[ext] || 'codicon-file';
}
