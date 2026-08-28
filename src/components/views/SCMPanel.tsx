import { useState, useCallback, useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';

interface SCMFile {
  path: string;
  name: string;
  status: 'M' | 'A' | 'D' | 'U';
  staged: boolean;
}

function getStatusColor(status: 'M' | 'A' | 'D' | 'U'): string {
  switch (status) {
    case 'M': return '#E2C08D';
    case 'A': return '#587C0C';
    case 'D': return '#F14C4C';
    case 'U': return '#007ACC';
    default: return 'var(--fg-muted)';
  }
}

function getStatusLabel(status: 'M' | 'A' | 'D' | 'U'): string {
  switch (status) {
    case 'M': return 'Modified';
    case 'A': return 'Added';
    case 'D': return 'Deleted';
    case 'U': return 'Untracked';
    default: return '';
  }
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: 'codicon-file-code', ts: 'codicon-file-code', jsx: 'codicon-file-code', js: 'codicon-file-code',
    html: 'codicon-file-html', css: 'codicon-file-css', json: 'codicon-file-json', md: 'codicon-file-text',
    py: 'codicon-file-code', go: 'codicon-file-code', rs: 'codicon-file-code',
  };
  return map[ext] || 'codicon-file';
}

function getFileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: '#3178C6', ts: '#3178C6', jsx: '#F7DF1E', js: '#F7DF1E',
    html: '#E34C26', css: '#563D7C', json: '#858585', md: '#083FA1',
    py: '#3776AB', go: '#00ADD8', rs: '#DEA584',
  };
  return map[ext] || '#858585';
}

const INITIAL_CHANGED_FILES: SCMFile[] = [
  { path: 'src/App.tsx', name: 'App.tsx', status: 'M', staged: false },
  { path: 'src/components/Header.tsx', name: 'Header.tsx', status: 'M', staged: false },
  { path: 'README.md', name: 'README.md', status: 'M', staged: false },
  { path: 'src/hooks/useCounter.ts', name: 'useCounter.ts', status: 'A', staged: false },
  { path: 'package.json', name: 'package.json', status: 'M', staged: false },
  { path: 'src/styles/global.css', name: 'global.css', status: 'D', staged: false },
  { path: 'public/favicon.ico', name: 'favicon.ico', status: 'U', staged: false },
  { path: '.env.local', name: '.env.local', status: 'U', staged: false },
];

// Mock diff content per file
const mockDiffs: Record<string, { oldLines: string[]; newLines: string[] }> = {
  'src/App.tsx': {
    oldLines: [
      'import { useState } from \'react\';',
      'import { Header } from \'./components/Header\';',
      '',
      'function App() {',
      '  const [title] = useState(\'VS Code Web Clone\');',
      '',
      '  return (',
      '    <div className="app">',
      '      <Header title={title} />',
    ],
    newLines: [
      'import { useState, useEffect } from \'react\';',
      'import { Header } from \'./components/Header\';',
      'import { Footer } from \'./components/Footer\';',
      'function App() {',
      '  const [title, setTitle] = useState(\'VS Code Web Clone\');',
      '  const [theme, setTheme] = useState(\'dark\');',
      '  return (',
      '    <div className={`app theme-${theme}`}>',
      '      <Header title={title} onTitleChange={setTitle} />',
      '      <Footer />',
    ],
  },
  'src/components/Header.tsx': {
    oldLines: [
      'export function Header({ title }: { title: string }) {',
      '  return (',
      '    <header className="header">',
      '      <h1>{title}</h1>',
      '    </header>',
      '  );',
      '}',
    ],
    newLines: [
      'interface HeaderProps {',
      '  title: string;',
      '  onTitleChange?: (title: string) => void;',
      '}',
      'export function Header({ title, onTitleChange }: HeaderProps) {',
      '  const [isEditing, setIsEditing] = useState(false);',
      '  return (',
      '    <header className="header">',
      '      {isEditing ? <input value={title} /> : <h1>{title}</h1>}',
      '    </header>',
      '  );',
      '}',
    ],
  },
  'README.md': {
    oldLines: [
      '# VS Code Web Clone',
      '',
      'A simple recreation of the VS Code editor.',
    ],
    newLines: [
      '# VS Code Web Clone',
      '',
      'A faithful, fully interactive recreation of the VS Code editor experience.',
      '',
      '## Features',
      '',
      '- Monaco Editor with syntax highlighting',
      '- File explorer with git integration',
      '- Integrated terminal with real commands',
    ],
  },
  'src/hooks/useCounter.ts': {
    oldLines: [],
    newLines: [
      'import { useState, useCallback } from \'react\';',
      '',
      'interface UseCounterReturn {',
      '  count: number;',
      '  increment: () => void;',
      '  decrement: () => void;',
      '}',
      '',
      'export function useCounter(initial = 0): UseCounterReturn {',
      '  const [count, setCount] = useState(initial);',
      '  const increment = useCallback(() => setCount(c => c + 1), []);',
      '  const decrement = useCallback(() => setCount(c => c - 1), []);',
      '  return { count, increment, decrement };',
      '}',
    ],
  },
  'package.json': {
    oldLines: [
      '    "react": "^18.2.0",',
      '    "react-dom": "^18.2.0",',
    ],
    newLines: [
      '    "react": "^19.0.0",',
      '    "react-dom": "^19.0.0",',
      '    "monaco-editor": "^0.52.0",',
      '    "zustand": "^5.0.0",',
    ],
  },
  'src/styles/global.css': {
    oldLines: [
      ':root { --primary: #007ACC; }',
      'body { margin: 0; }',
    ],
    newLines: [],
  },
  'public/favicon.ico': { oldLines: [], newLines: ['(binary file)'] },
  '.env.local': { oldLines: [], newLines: ['VITE_API_URL=http://localhost:3000', 'DATABASE_URL=postgres://localhost:5432/dev'] },
};

export default function SCMPanel() {
  const currentBranch = useAppStore((s) => s.currentBranch);
  const branches = useAppStore((s) => s.branches);
  const setCurrentBranch = useAppStore((s) => s.setCurrentBranch);
  const addGitCommit = useAppStore((s) => s.addGitCommit);
  const showToast = useAppStore((s) => s.showToast);

  const [changedFiles, setChangedFiles] = useState<SCMFile[]>(INITIAL_CHANGED_FILES);
  const [commitMessage, setCommitMessage] = useState('');
  const [expandedDiff, setExpandedDiff] = useState<string | null>(null);
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [changesExpanded, setChangesExpanded] = useState(true);
  const [stagedExpanded, setStagedExpanded] = useState(true);

  const stagedFiles = useMemo(() => changedFiles.filter(f => f.staged), [changedFiles]);
  const unstagedFiles = useMemo(() => changedFiles.filter(f => !f.staged), [changedFiles]);

  const handleStage = useCallback((path: string) => {
    setChangedFiles(prev => prev.map(f => f.path === path ? { ...f, staged: true } : f));
  }, []);

  const handleUnstage = useCallback((path: string) => {
    setChangedFiles(prev => prev.map(f => f.path === path ? { ...f, staged: false } : f));
  }, []);

  const handleStageAll = useCallback(() => {
    setChangedFiles(prev => prev.map(f => ({ ...f, staged: true })));
  }, []);

  const handleUnstageAll = useCallback(() => {
    setChangedFiles(prev => prev.map(f => ({ ...f, staged: false })));
  }, []);

  const handleDiscard = useCallback((path: string) => {
    setChangedFiles(prev => prev.filter(f => f.path !== path));
    showToast(`Discarded changes in ${path}`);
  }, [showToast]);

  const handleCommit = useCallback(() => {
    if (!commitMessage.trim() || stagedFiles.length === 0) return;
    addGitCommit(commitMessage.trim());
    setChangedFiles(prev => prev.filter(f => !f.staged));
    setCommitMessage('');
    showToast(`${stagedFiles.length} file${stagedFiles.length !== 1 ? 's' : ''} committed: ${commitMessage.trim()}`);
  }, [commitMessage, stagedFiles, addGitCommit, showToast]);

  const handleBranchSwitch = useCallback((branch: string) => {
    if (branch !== currentBranch) {
      setCurrentBranch(branch);
      showToast(`Switched to branch '${branch}'`);
    }
    setShowBranchDropdown(false);
  }, [currentBranch, setCurrentBranch, showToast]);

  const toggleDiff = useCallback((path: string) => {
    setExpandedDiff(prev => prev === path ? null : path);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Branch Header */}
      <div
        className="flex items-center justify-between"
        style={{ height: 35, padding: '0 12px', borderBottom: '1px solid var(--border)', position: 'relative' }}
      >
        <div
          className="flex items-center"
          style={{ gap: 6, cursor: 'pointer' }}
          onClick={() => setShowBranchDropdown(!showBranchDropdown)}
        >
          <span className="codicon codicon-git-branch" style={{ fontSize: 14, color: 'var(--fg-primary)' }} />
          <span style={{ fontSize: 13, color: 'var(--fg-primary)', fontWeight: 500 }}>{currentBranch}</span>
          <span className={`codicon ${showBranchDropdown ? 'codicon-chevron-up' : 'codicon-chevron-down'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
        </div>
        <div className="flex items-center" style={{ gap: 4 }}>
          <span className="codicon codicon-refresh" style={{ fontSize: 14, color: 'var(--fg-secondary)', cursor: 'pointer' }} title="Refresh" />
          <span className="codicon codicon-cloud-download" style={{ fontSize: 14, color: 'var(--fg-secondary)', cursor: 'pointer' }} title="Pull" />
        </div>

        {/* Branch Dropdown */}
        {showBranchDropdown && (
          <div
            style={{
              position: 'absolute', top: 36, left: 8, minWidth: 180, background: 'var(--bg-tertiary)',
              border: '1px solid var(--border)', boxShadow: '0 2px 8px rgba(0,0,0,0.36)', zIndex: 100,
              padding: '4px 0',
            }}
          >
            {branches.map(branch => (
              <div
                key={branch}
                className="flex items-center"
                style={{
                  height: 26, padding: '0 12px', gap: 6, cursor: 'pointer',
                  transition: 'background 80ms',
                }}
                onClick={() => handleBranchSwitch(branch)}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-active)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                {branch === currentBranch && (
                  <span className="codicon codicon-check" style={{ fontSize: 12, color: 'var(--fg-primary)', width: 16 }} />
                )}
                {branch !== currentBranch && <span style={{ width: 16 }} />}
                <span className="codicon codicon-git-branch" style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
                <span style={{ fontSize: 13, color: 'var(--fg-primary)', fontWeight: branch === currentBranch ? 600 : 400 }}>{branch}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto" style={{ padding: '8px 0' }}>
        {/* Commit Message */}
        <div style={{ padding: '0 12px', marginBottom: 8 }}>
          <textarea
            placeholder={stagedFiles.length > 0 ? 'Message (Ctrl+Enter to commit)' : 'There are no changes to commit'}
            value={commitMessage}
            onChange={(e) => setCommitMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.ctrlKey) {
                e.preventDefault();
                handleCommit();
              }
            }}
            style={{
              width: '100%', height: 60, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 13, padding: 6, outline: 'none', fontFamily: 'inherit',
              resize: 'none', borderRadius: 2,
            }}
          />
          <div className="flex items-center" style={{ gap: 4, marginTop: 6 }}>
            <button
              onClick={handleCommit}
              disabled={!commitMessage.trim() || stagedFiles.length === 0}
              className="flex items-center"
              style={{
                padding: '4px 12px', background: stagedFiles.length > 0 && commitMessage.trim() ? '#2EA043' : 'var(--bg-quaternary)',
                color: stagedFiles.length > 0 && commitMessage.trim() ? '#FFFFFF' : 'var(--fg-muted)',
                border: 'none', fontSize: 12, cursor: stagedFiles.length > 0 && commitMessage.trim() ? 'pointer' : 'not-allowed',
                borderRadius: 3, fontFamily: 'inherit', gap: 4, fontWeight: 500,
                transition: 'background 80ms',
              }}
              onMouseEnter={(e) => {
                if (stagedFiles.length > 0 && commitMessage.trim()) e.currentTarget.style.background = '#3FB950';
              }}
              onMouseLeave={(e) => {
                if (stagedFiles.length > 0 && commitMessage.trim()) e.currentTarget.style.background = '#2EA043';
              }}
            >
              <span className="codicon codicon-check" style={{ fontSize: 12 }} />
              Commit
            </button>
            <button
              onClick={handleStageAll}
              title="Stage All"
              className="flex items-center justify-center"
              style={{
                width: 26, height: 26, background: 'transparent', border: 'none',
                color: 'var(--fg-secondary)', cursor: 'pointer', borderRadius: 3,
              }}
            >
              <span className="codicon codicon-plus" style={{ fontSize: 14 }} />
            </button>
            <button
              onClick={handleUnstageAll}
              title="Unstage All"
              className="flex items-center justify-center"
              style={{
                width: 26, height: 26, background: 'transparent', border: 'none',
                color: 'var(--fg-secondary)', cursor: 'pointer', borderRadius: 3,
              }}
            >
              <span className="codicon codicon-minus" style={{ fontSize: 14 }} />
            </button>
            <button
              title="Discard All"
              className="flex items-center justify-center"
              style={{
                width: 26, height: 26, background: 'transparent', border: 'none',
                color: 'var(--fg-secondary)', cursor: 'pointer', borderRadius: 3,
              }}
            >
              <span className="codicon codicon-discard" style={{ fontSize: 14 }} />
            </button>
          </div>
        </div>

        {/* Changes (Unstaged) Section */}
        {unstagedFiles.length > 0 && (
          <div style={{ marginBottom: 4 }}>
            <div
              className="flex items-center justify-between"
              style={{
                height: 22, padding: '0 12px 0 8px', cursor: 'pointer',
              }}
              onClick={() => setChangesExpanded(!changesExpanded)}
            >
              <div className="flex items-center" style={{ gap: 4 }}>
                <span className={`codicon ${changesExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Changes
                </span>
                <span style={{
                  fontSize: 10, color: 'var(--fg-secondary)', background: 'var(--bg-quaternary)',
                  padding: '0 4px', borderRadius: 8, minWidth: 16, textAlign: 'center',
                }}>
                  {unstagedFiles.length}
                </span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); handleStageAll(); }}
                className="codicon codicon-plus"
                title="Stage All"
                style={{ fontSize: 12, color: 'var(--fg-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              />
            </div>
            {changesExpanded && unstagedFiles.map(file => (
              <ChangedFileRow
                key={file.path}
                file={file}
                isExpanded={expandedDiff === file.path}
                onToggleDiff={() => toggleDiff(file.path)}
                onStage={() => handleStage(file.path)}
                onUnstage={() => handleUnstage(file.path)}
                onDiscard={() => handleDiscard(file.path)}
              />
            ))}
          </div>
        )}

        {/* Staged Changes Section */}
        {stagedFiles.length > 0 && (
          <div>
            <div
              className="flex items-center justify-between"
              style={{
                height: 22, padding: '0 12px 0 8px', cursor: 'pointer',
              }}
              onClick={() => setStagedExpanded(!stagedExpanded)}
            >
              <div className="flex items-center" style={{ gap: 4 }}>
                <span className={`codicon ${stagedExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Staged Changes
                </span>
                <span style={{
                  fontSize: 10, color: 'var(--fg-secondary)', background: 'var(--bg-quaternary)',
                  padding: '0 4px', borderRadius: 8, minWidth: 16, textAlign: 'center',
                }}>
                  {stagedFiles.length}
                </span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); handleUnstageAll(); }}
                className="codicon codicon-minus"
                title="Unstage All"
                style={{ fontSize: 12, color: 'var(--fg-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              />
            </div>
            {stagedExpanded && stagedFiles.map(file => (
              <ChangedFileRow
                key={file.path}
                file={file}
                isExpanded={expandedDiff === file.path}
                onToggleDiff={() => toggleDiff(file.path)}
                onStage={() => handleStage(file.path)}
                onUnstage={() => handleUnstage(file.path)}
                onDiscard={() => handleDiscard(file.path)}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {changedFiles.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 40, padding: '0 20px' }}>
            There are no changes to commit
          </div>
        )}
      </div>
    </div>
  );
}

function ChangedFileRow({
  file,
  isExpanded,
  onToggleDiff,
  onStage,
  onUnstage,
  onDiscard,
}: {
  file: SCMFile;
  isExpanded: boolean;
  onToggleDiff: () => void;
  onStage: () => void;
  onUnstage: () => void;
  onDiscard: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [actionHover, setActionHover] = useState<string | null>(null);

  return (
    <div>
      <div
        className="flex items-center"
        style={{
          height: 22, paddingLeft: 20, paddingRight: 8, cursor: 'pointer',
          gap: 6, transition: 'background 80ms',
        }}
        onClick={onToggleDiff}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-hover)'; setHovered(true); }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; setHovered(false); }}
      >
        {/* Checkbox for stage/unstage */}
        <input
          type="checkbox"
          checked={file.staged}
          onChange={() => file.staged ? onUnstage() : onStage()}
          onClick={(e) => e.stopPropagation()}
          style={{ margin: 0, cursor: 'pointer', width: 12, height: 12 }}
        />
        <span style={{
          fontSize: 10, fontWeight: 700, color: getStatusColor(file.status),
          background: `${getStatusColor(file.status)}22`, padding: '0 3px', borderRadius: 3,
          minWidth: 14, textAlign: 'center',
        }}>
          {file.status}
        </span>
        <span className={`codicon ${getFileIcon(file.name)}`} style={{ fontSize: 14, color: getFileIconColor(file.name) }} />
        <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {file.name}
        </span>
        <span style={{ fontSize: 10, color: 'var(--fg-muted)', marginLeft: 4 }}>
          {getStatusLabel(file.status)}
        </span>
        {hovered && (
          <div className="flex items-center" style={{ gap: 2, marginLeft: 4 }}>
            {!file.staged ? (
              <button
                onClick={(e) => { e.stopPropagation(); onStage(); }}
                onMouseEnter={() => setActionHover('stage')}
                onMouseLeave={() => setActionHover(null)}
                className="codicon codicon-plus"
                title="Stage"
                style={{
                  fontSize: 12, color: actionHover === 'stage' ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                  background: 'transparent', border: 'none', cursor: 'pointer', padding: 2,
                }}
              />
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); onUnstage(); }}
                onMouseEnter={() => setActionHover('unstage')}
                onMouseLeave={() => setActionHover(null)}
                className="codicon codicon-minus"
                title="Unstage"
                style={{
                  fontSize: 12, color: actionHover === 'unstage' ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                  background: 'transparent', border: 'none', cursor: 'pointer', padding: 2,
                }}
              />
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onDiscard(); }}
              onMouseEnter={() => setActionHover('discard')}
              onMouseLeave={() => setActionHover(null)}
              className="codicon codicon-discard"
              title="Discard Changes"
              style={{
                fontSize: 12, color: actionHover === 'discard' ? 'var(--error)' : 'var(--fg-secondary)',
                background: 'transparent', border: 'none', cursor: 'pointer', padding: 2,
              }}
            />
          </div>
        )}
      </div>

      {/* Inline diff view */}
      {isExpanded && mockDiffs[file.path] && (
        <DiffView diff={mockDiffs[file.path]} filePath={file.path} />
      )}
    </div>
  );
}

function DiffView({ diff, filePath }: { diff: { oldLines: string[]; newLines: string[] }; filePath: string }) {
  // Compute a simple line-by-line diff
  const diffLines = useMemo(() => {
    const lines: { type: 'old' | 'new' | 'context'; text: string; oldNum?: number; newNum?: number }[] = [];
    const maxLen = Math.max(diff.oldLines.length, diff.newLines.length);
    let oldNum = 1;
    let newNum = 1;

    for (let i = 0; i < maxLen; i++) {
      const oldLine = diff.oldLines[i];
      const newLine = diff.newLines[i];

      if (oldLine !== undefined && newLine === undefined) {
        lines.push({ type: 'old', text: oldLine, oldNum: oldNum++ });
      } else if (oldLine === undefined && newLine !== undefined) {
        lines.push({ type: 'new', text: newLine, newNum: newNum++ });
      } else if (oldLine !== newLine) {
        if (oldLine !== undefined) lines.push({ type: 'old', text: oldLine, oldNum: oldNum++ });
        if (newLine !== undefined) lines.push({ type: 'new', text: newLine, newNum: newNum++ });
      } else {
        lines.push({ type: 'context', text: oldLine || '', oldNum: oldNum++, newNum: newNum++ });
      }
    }
    return lines;
  }, [diff]);

  return (
    <div style={{ marginLeft: 20, marginRight: 4, background: 'var(--bg-primary)', border: '1px solid var(--border)', fontFamily: 'var(--font-mono, monospace)' }}>
      <div style={{ height: 22, display: 'flex', alignItems: 'center', padding: '0 8px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
        <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>{filePath}</span>
      </div>
      {diffLines.map((line, idx) => (
        <div
          key={idx}
          className="flex"
          style={{
            minHeight: 18, fontSize: 12,
            background: line.type === 'old' ? '#572A20' : line.type === 'new' ? '#244124' : 'transparent',
          }}
        >
          <span style={{ width: 28, textAlign: 'right', paddingRight: 6, color: 'var(--fg-muted)', fontSize: 10, userSelect: 'none', flexShrink: 0 }}>
            {line.oldNum ?? ''}
          </span>
          <span style={{ width: 28, textAlign: 'right', paddingRight: 6, color: 'var(--fg-muted)', fontSize: 10, userSelect: 'none', flexShrink: 0 }}>
            {line.newNum ?? ''}
          </span>
          <span style={{
            width: 14, textAlign: 'center', flexShrink: 0, fontSize: 11, fontWeight: 700,
            color: line.type === 'old' ? '#F14C4C' : line.type === 'new' ? '#2EA043' : 'var(--fg-muted)',
          }}>
            {line.type === 'old' ? '-' : line.type === 'new' ? '+' : ' '}
          </span>
          <span style={{
            color: line.type === 'old' ? '#F48771' : line.type === 'new' ? '#89D185' : 'var(--fg-secondary)',
            whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {line.text}
          </span>
        </div>
      ))}
    </div>
  );
}
