import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import type { PanelTab } from '@/types';
import LiveServerPanel from '@/components/LiveServerPanel';

const PANEL_TABS: { id: PanelTab; label: string }[] = [
  { id: 'terminal', label: 'TERMINAL' },
  { id: 'output', label: 'OUTPUT' },
  { id: 'problems', label: 'PROBLEMS' },
  { id: 'debug', label: 'DEBUG CONSOLE' },
  { id: 'preview', label: 'PREVIEW' },
];

// ---- Terminal ----
function TerminalView() {
  const terminalTabs = useAppStore((s) => s.terminalTabs);
  const activeTerminalId = useAppStore((s) => s.activeTerminalId);
  const createTerminalTab = useAppStore((s) => s.createTerminalTab);
  const closeTerminalTab = useAppStore((s) => s.closeTerminalTab);
  const setActiveTerminal = useAppStore((s) => s.setActiveTerminal);
  const updateTerminalHistory = useAppStore((s) => s.updateTerminalHistory);
  const updateTerminalCwd = useAppStore((s) => s.updateTerminalCwd);
  const appendTerminalCommand = useAppStore((s) => s.appendTerminalCommand);

  const activeTab = terminalTabs.find((t) => t.id === activeTerminalId) || terminalTabs[0];

  const [input, setInput] = useState('');
  const [localHistory, setLocalHistory] = useState<{ type: string; content: string }[]>([]);
  const [localCwd, setLocalCwd] = useState('/workspace');
  const [commandHistoryIndex, setCommandHistoryIndex] = useState(-1);
  const [tempInput, setTempInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync local state from active tab
  useEffect(() => {
    if (activeTab) {
      setLocalHistory(activeTab.history);
      setLocalCwd(activeTab.cwd);
      setInput('');
      setCommandHistoryIndex(-1);
      setTempInput('');
    }
  }, [activeTab?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localHistory]);

  const fileContents = useAppStore((s) => s.fileContents);

  const executeCommand = useCallback(
    (rawCmd: string) => {
      const trimmed = rawCmd.trim();
      if (!trimmed) return;

      const tabId = activeTab?.id;
      if (!tabId) return;

      const cwd = localCwd;
      const newHistory = [...localHistory, { type: 'prompt', content: `${cwd}$ ${trimmed}` }];
      const parts = trimmed.split(' ');
      const command = parts[0];
      const args = parts.slice(1);

      // Save to command history
      appendTerminalCommand(tabId, trimmed);

      let output = '';

      switch (command) {
        case 'help':
          output = [
            'Available commands:',
            '  help              Show this help message',
            '  ls [path]         List files in directory',
            '  ls -la            List all files with details',
            '  cd <path>         Change directory',
            '  cd ..             Go to parent directory',
            '  pwd               Print working directory',
            '  cat <file>        Display file contents',
            '  clear             Clear terminal',
            '  echo <text>       Print text',
            '  git status        Show git status',
            '  git log           Show recent commits',
            '  git branch        List branches',
            '  npm run dev       Start dev server',
            '  npm install       Install dependencies',
          ].join('\n');
          break;
        case 'ls':
          if (args.includes('-la')) {
            output = [
              'total 32',
              'drwxr-xr-x  6 user user 4096 Jan 14 10:00 .',
              'drwxr-xr-x  3 user user 4096 Jan 14 09:00 ..',
              '-rw-r--r--  1 user user  220 Jan 14 10:00 .gitignore',
              '-rw-r--r--  1 user user  891 Jan 14 10:00 README.md',
              '-rw-r--r--  1 user user  680 Jan 14 10:00 package.json',
              'drwxr-xr-x  2 user user 4096 Jan 14 10:00 public',
              'drwxr-xr-x  4 user user 4096 Jan 14 10:00 src',
              '-rw-r--r--  1 user user  340 Jan 14 10:00 tsconfig.json',
              '-rw-r--r--  1 user user  245 Jan 14 10:00 vite.config.ts',
            ].join('\n');
          } else {
            output = 'public  src  .gitignore  README.md  package.json  tsconfig.json  vite.config.ts';
          }
          break;
        case 'cd':
          if (args[0] === '..') {
            const newCwd = cwd === '/' ? '/' : cwd.substring(0, cwd.lastIndexOf('/')) || '/';
            setLocalCwd(newCwd);
            updateTerminalCwd(tabId, newCwd);
          } else if (args[0]?.startsWith('/')) {
            setLocalCwd(args[0]);
            updateTerminalCwd(tabId, args[0]);
          } else if (args[0]) {
            const newCwd = `${cwd}/${args[0]}`.replace(/\/+/g, '/');
            setLocalCwd(newCwd);
            updateTerminalCwd(tabId, newCwd);
          }
          break;
        case 'pwd':
          output = cwd;
          break;
        case 'cat':
          if (args[0]) {
            const filePath = args[0].startsWith('/') ? args[0] : `${cwd}/${args[0]}`;
            const content = fileContents[filePath];
            if (content !== undefined) {
              output = content;
            } else {
              output = `cat: ${args[0]}: No such file or directory`;
            }
          } else {
            output = 'cat: missing file argument';
          }
          break;
        case 'clear':
          setLocalHistory([]);
          updateTerminalHistory(tabId, []);
          setInput('');
          return;
        case 'echo':
          output = args.join(' ');
          break;
        case 'git':
          if (args[0] === 'status') {
            output = [
              'On branch main',
              'Changes not staged for commit:',
              '  modified:   README.md',
              '  modified:   src/App.tsx',
              '',
              'no changes added to commit',
            ].join('\n');
          } else if (args[0] === 'log') {
            output = [
              'a1b2c3d Initial commit',
              'e4f5g6h Add README and project structure',
              'i7j8k9l Setup TypeScript and Vite config',
              'm0n1o2p Add basic React components',
              'q3r4s5t Implement file explorer sidebar',
            ].join('\n');
          } else if (args[0] === 'branch') {
            output = ['* main', '  develop', '  feature/auth'].join('\n');
          } else {
            output = `git: '${args[0]}' is not a git command.`;
          }
          break;
        case 'npm':
          if (args[0] === 'run' && args[1] === 'dev') {
            output = [
              '> vscode-web-clone@1.0.0 dev',
              '> vite',
              '',
              '  VITE v6.0.0  ready in 234 ms',
              '',
              '  ➜  Local:   http://localhost:3000/',
              '  ➜  Network: use --host to expose',
              '  ➜  press h + enter to show help',
            ].join('\n');
          } else if (args[0] === 'install') {
            output = [
              'added 142 packages in 2.4s',
              '',
              'found 0 vulnerabilities',
            ].join('\n');
          } else {
            output = `npm: Unknown command: ${args.join(' ')}`;
          }
          break;
        default:
          output = `Command not found: ${command}. Type "help" for available commands.`;
      }

      const updatedHistory = [...newHistory, { type: 'output', content: output }];
      setLocalHistory(updatedHistory);
      updateTerminalHistory(tabId, updatedHistory);
      setInput('');
      setCommandHistoryIndex(-1);
    },
    [localHistory, localCwd, fileContents, activeTab, updateTerminalHistory, updateTerminalCwd, appendTerminalCommand]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const tab = activeTab;
    if (!tab) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const cmds = tab.commandHistory;
      if (cmds.length === 0) return;
      const newIndex = commandHistoryIndex === -1 ? cmds.length - 1 : Math.max(0, commandHistoryIndex - 1);
      if (commandHistoryIndex === -1) {
        setTempInput(input);
      }
      setCommandHistoryIndex(newIndex);
      setInput(cmds[newIndex]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const cmds = tab.commandHistory;
      if (cmds.length === 0 || commandHistoryIndex === -1) return;
      const newIndex = commandHistoryIndex + 1;
      if (newIndex >= cmds.length) {
        setCommandHistoryIndex(-1);
        setInput(tempInput);
      } else {
        setCommandHistoryIndex(newIndex);
        setInput(cmds[newIndex]);
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Terminal Tab Bar */}
      <div
        className="flex items-center shrink-0"
        style={{
          height: 30,
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
          padding: '0 4px',
          gap: 2,
        }}
      >
        {terminalTabs.map((tab) => (
          <div
            key={tab.id}
            className="flex items-center"
            style={{
              height: 26,
              padding: '0 8px',
              fontSize: 12,
              cursor: 'pointer',
              background: tab.id === activeTerminalId ? 'var(--bg-primary)' : 'transparent',
              color: tab.id === activeTerminalId ? 'var(--fg-primary)' : 'var(--fg-secondary)',
              borderTop: tab.id === activeTerminalId ? '1px solid var(--accent-blue)' : '1px solid transparent',
              gap: 6,
            }}
            onClick={() => setActiveTerminal(tab.id)}
          >
            <span style={{ fontSize: 10 }}>$</span>
            <span>{tab.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); closeTerminalTab(tab.id); }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--fg-secondary)',
                cursor: 'pointer',
                padding: 0,
                fontSize: 12,
                width: 16,
                height: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 3,
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--error)'; (e.currentTarget as HTMLElement).style.color = '#fff'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; }}
            >
              <span className="codicon codicon-close" style={{ fontSize: 10 }} />
            </button>
          </div>
        ))}
        <button
          onClick={createTerminalTab}
          title="New Terminal"
          style={{
            width: 22,
            height: 22,
            background: 'transparent',
            border: 'none',
            color: 'var(--fg-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 3,
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'; (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; }}
        >
          <span className="codicon codicon-add" style={{ fontSize: 12 }} />
        </button>
      </div>

      {/* Terminal Content */}
      <div className="flex flex-col flex-1" onClick={() => inputRef.current?.focus()}>
        <div
          ref={scrollRef}
          className="flex-1 overflow-auto"
          style={{
            padding: '4px 12px',
            fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
            fontSize: 13,
            lineHeight: 1.4,
            whiteSpace: 'pre-wrap',
          }}
        >
          {localHistory.map((line, i) => (
            <div
              key={`${activeTab?.id}-${i}`}
              style={{
                color: line.type === 'prompt'
                  ? 'var(--fg-primary)'
                  : 'var(--fg-secondary)',
              }}
            >
              {line.content}
            </div>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="flex items-center shrink-0" style={{ padding: '2px 12px' }}>
          <span
            style={{
              color: 'var(--fg-primary)',
              fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
              fontSize: 13,
              marginRight: 8,
              whiteSpace: 'nowrap',
            }}
          >
            {localCwd}$
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--fg-primary)',
              fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
              fontSize: 13,
              outline: 'none',
              caretColor: 'var(--fg-primary)',
            }}
            spellCheck={false}
            autoComplete="off"
          />
        </form>
      </div>
    </div>
  );
}

// ---- Output ----
function OutputView() {
  const [channel, setChannel] = useState('Vite');
  const channels = ['Vite', 'TypeScript', 'ESLint', 'Log (Window)'];

  const logs: Record<string, string[]> = {
    'Vite': [
      '[vite] connected.',
      '[vite] hmr update /src/App.tsx',
      '[vite] page reload src/components/Header.tsx',
      '12:34:56 PM [vite] Internal server error: Cannot find module \'./styles.css\'',
      '[vite] hmr update /src/styles/global.css',
      '12:35:02 PM [vite] server restarted.',
    ],
    'TypeScript': [
      '[tsc] Starting compilation in watch mode...',
      '[tsc] Found 0 errors. Watching for file changes.',
      '[tsc] File change detected. Starting incremental compilation...',
      '[tsc] Found 0 errors. Watching for file changes.',
    ],
    'ESLint': [
      '[eslint] src/App.tsx:1:8 warning: \'React\' is defined but never used',
      '[eslint] src/hooks/useCounter.ts:1:10 warning: \'useState\' is defined but never used',
      '[eslint] 2 problems (0 errors, 2 warnings)',
    ],
    'Log (Window)': [
      '[2024-01-14T10:00:00.000Z] info: VS Code: Web Clone initialized',
      '[2024-01-14T10:00:00.500Z] info: Monaco Editor loaded',
      '[2024-01-14T10:00:01.000Z] info: IndexedDB connected',
      '[2024-01-14T10:00:01.500Z] info: Extensions loaded: 0',
    ],
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center" style={{ padding: '4px 12px', gap: 8, borderBottom: '1px solid var(--border)' }}>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border)',
            color: 'var(--fg-primary)',
            fontSize: 12,
            padding: '2px 6px',
            outline: 'none',
            fontFamily: 'inherit',
            borderRadius: 3,
          }}
        >
          {channels.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div
        className="flex-1 overflow-auto"
        style={{
          padding: '4px 12px',
          fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        {logs[channel]?.map((line, i) => (
          <div
            key={i}
            style={{
              color: line.includes('error')
                ? 'var(--error)'
                : line.includes('warning')
                ? 'var(--warning)'
                : 'var(--fg-secondary)',
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Problems ----
function ProblemsView() {
  const problems = useAppStore((s) => s.problems);
  const openTab = useAppStore((s) => s.openTab);

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;
  const infoCount = problems.filter((p) => p.severity === 'info').length;

  const severityIcon = (severity: string) => {
    switch (severity) {
      case 'error': return 'codicon-error';
      case 'warning': return 'codicon-warning';
      default: return 'codicon-info';
    }
  };

  const severityColor = (severity: string) => {
    switch (severity) {
      case 'error': return 'var(--error)';
      case 'warning': return 'var(--warning)';
      default: return 'var(--info)';
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center shrink-0"
        style={{
          height: 26,
          padding: '0 12px',
          gap: 16,
          borderBottom: '1px solid var(--border)',
          fontSize: 12,
          color: 'var(--fg-secondary)',
        }}
      >
        <span>{errorCount} Errors</span>
        <span>{warningCount} Warnings</span>
        <span>{infoCount} Infos</span>
      </div>
      <div className="flex-1 overflow-auto">
        {problems.map((problem) => (
          <div
            key={problem.id}
            className="flex items-center"
            style={{
              height: 22,
              padding: '0 12px',
              gap: 8,
              cursor: 'pointer',
              borderBottom: '1px solid var(--border)',
            }}
            onClick={() => openTab(`/workspace/${problem.file}`)}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-hover)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className={`codicon ${severityIcon(problem.severity)}`} style={{ fontSize: 14, color: severityColor(problem.severity) }} />
            <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {problem.message}
            </span>
            <span style={{ fontSize: 11, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
              {problem.file}:{problem.line}:{problem.column}
            </span>
            <span style={{ fontSize: 11, color: 'var(--fg-secondary)', marginLeft: 8 }}>{problem.source}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Debug Console ----
function DebugConsoleView() {
  const [history, setHistory] = useState<{ input: string; output: string; error?: boolean }[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const blocked = ['fetch', 'location', 'document', 'cookie', 'eval', 'Function', 'XMLHttpRequest', 'WebSocket', 'import'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const trimmed = input.trim();
    let output = '';
    let isError = false;

    try {
      // Check for blocked APIs
      for (const block of blocked) {
        if (trimmed.includes(block)) {
          throw new Error(`${block} is not allowed in debug console sandbox`);
        }
      }

      // Simple evaluation using Function constructor
      const result = new Function(`"use strict"; return (${trimmed})`)();
      output = result === undefined ? 'undefined' : JSON.stringify(result, null, 2);
    } catch (err) {
      output = (err as Error).message;
      isError = true;
    }

    setHistory([...history, { input: trimmed, output, error: isError }]);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full">
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto"
        style={{
          padding: '4px 12px',
          fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        {history.map((entry, i) => (
          <div key={i}>
            <div style={{ color: 'var(--fg-primary)' }}>&gt; {entry.input}</div>
            <div style={{ color: entry.error ? 'var(--error)' : 'var(--fg-secondary)', marginBottom: 4, whiteSpace: 'pre-wrap' }}>
              {entry.output}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="flex items-center shrink-0" style={{ padding: '2px 12px', borderTop: '1px solid var(--border)' }}>
        <span style={{ color: 'var(--fg-primary)', marginRight: 8, fontFamily: 'monospace' }}>&gt;</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            color: 'var(--fg-primary)',
            fontFamily: "'Cascadia Code', 'SF Mono', 'Consolas', monospace",
            fontSize: 13,
            outline: 'none',
            caretColor: 'var(--fg-primary)',
          }}
          spellCheck={false}
          autoComplete="off"
        />
      </form>
    </div>
  );
}

export default function Panel() {
  const activePanelTab = useAppStore((s) => s.activePanelTab);
  const setActivePanelTab = useAppStore((s) => s.setActivePanelTab);
  const panelHeight = useAppStore((s) => s.panelHeight);
  const setPanelHeight = useAppStore((s) => s.setPanelHeight);
  const togglePanel = useAppStore((s) => s.togglePanel);
  const problems = useAppStore((s) => s.problems);
  const isResizing = useRef(false);

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  const handleMouseDown = useCallback(() => {
    isResizing.current = true;
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useState(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!isResizing.current) return;
      const newHeight = window.innerHeight - e.clientY;
      setPanelHeight(Math.max(100, Math.min(newHeight, window.innerHeight * 0.7)));
    }
    function handleMouseUp() {
      isResizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  });

  const renderContent = () => {
    switch (activePanelTab) {
      case 'terminal': return <TerminalView />;
      case 'output': return <OutputView />;
      case 'problems': return <ProblemsView />;
      case 'debug': return <DebugConsoleView />;
      case 'preview': return <LiveServerPanel />;
      default: return <TerminalView />;
    }
  };

  return (
    <>
      {/* Resize handle */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          height: 4,
          cursor: 'row-resize',
          background: 'transparent',
          flexShrink: 0,
          zIndex: 10,
        }}
      />
      <div
        className="shrink-0 flex flex-col overflow-hidden"
        style={{
          height: panelHeight,
          background: 'var(--bg-secondary)',
          borderTop: '1px solid var(--border)',
        }}
      >
        {/* Panel Tab Bar */}
        <div className="flex items-center justify-between shrink-0" style={{ height: 35, padding: '0 12px' }}>
          <div className="flex items-center gap-0">
            {PANEL_TABS.map((tab) => (
              <button
                key={tab.id}
                className="panel-tab"
                onClick={() => setActivePanelTab(tab.id)}
                style={{
                  padding: '8px 12px',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: activePanelTab === tab.id ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                  background: activePanelTab === tab.id ? 'var(--bg-primary)' : 'transparent',
                  border: 'none',
                  borderBottom: activePanelTab === tab.id ? '1px solid var(--fg-primary)' : '1px solid transparent',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  position: 'relative',
                }}
              >
                {tab.label}
                {tab.id === 'problems' && (errorCount + warningCount > 0) && (
                  <span
                    style={{
                      marginLeft: 4,
                      fontSize: 10,
                      padding: '0 4px',
                      borderRadius: 8,
                      background: errorCount > 0 ? 'var(--error)' : 'var(--warning)',
                      color: '#fff',
                    }}
                  >
                    {errorCount + warningCount}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              title="Maximize Panel"
              onClick={() => setPanelHeight(400)}
              style={{ background: 'transparent', border: 'none', color: 'var(--fg-secondary)', cursor: 'pointer', padding: 4 }}
            >
              <span className="codicon codicon-chevron-up" style={{ fontSize: 14 }} />
            </button>
            <button
              title="Close Panel"
              onClick={() => togglePanel()}
              style={{ background: 'transparent', border: 'none', color: 'var(--fg-secondary)', cursor: 'pointer', padding: 4 }}
            >
              <span className="codicon codicon-close" style={{ fontSize: 14 }} />
            </button>
          </div>
        </div>

        {/* Panel Content */}
        <div className="flex-1 overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
          {renderContent()}
        </div>
      </div>
    </>
  );
}
