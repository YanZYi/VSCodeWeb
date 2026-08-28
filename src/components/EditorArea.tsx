import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useAppStore } from '@/store/useAppStore';
import { formatWithPrettier, isPrettierSupported } from '@/extensions/prettier';
import { runESLint, isESLintSupported, diagnosticsToProblems } from '@/extensions/eslint';
import { getFileBlame, createBlameDecorations } from '@/extensions/gitlens';
import { isHTMLFile } from '@/extensions/liveServer';
import { isHttpFile } from '@/extensions/restClient';
import RestClientPanel from '@/components/RestClientPanel';
import * as monaco from 'monaco-editor';

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: 'codicon-file-code',
    ts: 'codicon-file-code',
    jsx: 'codicon-file-code',
    js: 'codicon-file-code',
    html: 'codicon-file-html',
    css: 'codicon-file-css',
    json: 'codicon-file-json',
    md: 'codicon-file-text',
  };
  return map[ext] || 'codicon-file';
}

function getFileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: '#3178C6', ts: '#3178C6', jsx: '#F7DF1E', js: '#F7DF1E',
    html: '#E34C26', css: '#563D7C', json: '#858585', md: '#083FA1',
  };
  return map[ext] || '#858585';
}

function WelcomePage() {
  const openNewTab = useAppStore((s) => s.openNewTab);
  const openTab = useAppStore((s) => s.openTab);
  const showToast = useAppStore((s) => s.showToast);

  const recentFiles = [
    { name: 'App.tsx', path: '/workspace/src/App.tsx' },
    { name: 'main.tsx', path: '/workspace/src/main.tsx' },
    { name: 'package.json', path: '/workspace/package.json' },
    { name: 'README.md', path: '/workspace/README.md' },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full" style={{ background: 'var(--bg-primary)' }}>
      <div className="flex flex-col items-center" style={{ maxWidth: 500 }}>
        {/* VS Code Logo */}
        <svg width="120" height="120" viewBox="0 0 100 100" fill="none" style={{ marginBottom: 24 }}>
          <path d="M30 20L70 50L30 80V20Z" fill="var(--accent-blue)" opacity={0.3} />
          <path d="M35 25L65 50L35 75" stroke="var(--accent-blue)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M65 30L80 50L65 70" stroke="var(--accent-blue)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>

        <h1 style={{ fontSize: 24, color: 'var(--fg-primary)', marginBottom: 24, fontWeight: 400 }}>
          Welcome to VS Code Web
        </h1>

        <div className="flex gap-12" style={{ width: '100%' }}>
          {/* Start column */}
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Start
            </h2>
            <div className="flex flex-col gap-2">
              <button
                className="welcome-link flex items-center gap-2"
                onClick={() => openNewTab()}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', padding: '4px 0', color: 'var(--fg-primary)', fontSize: 13, fontFamily: 'inherit' }}
              >
                <span className="codicon codicon-new-file" style={{ color: 'var(--accent-blue)' }} />
                <span style={{ color: 'var(--accent-blue)' }}>New File...</span>
              </button>
              <button
                className="welcome-link flex items-center gap-2"
                onClick={() => showToast('Open Folder dialog')}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', padding: '4px 0', color: 'var(--fg-primary)', fontSize: 13, fontFamily: 'inherit' }}
              >
                <span className="codicon codicon-folder-opened" style={{ color: 'var(--accent-blue)' }} />
                <span style={{ color: 'var(--accent-blue)' }}>Open Folder...</span>
              </button>
              <button
                className="welcome-link flex items-center gap-2"
                onClick={() => showToast('Clone Git Repository')}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', padding: '4px 0', color: 'var(--fg-primary)', fontSize: 13, fontFamily: 'inherit' }}
              >
                <span className="codicon codicon-source-control" style={{ color: 'var(--accent-blue)' }} />
                <span style={{ color: 'var(--accent-blue)' }}>Clone Git Repository...</span>
              </button>
            </div>
          </div>

          {/* Recent column */}
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Recent
            </h2>
            <div className="flex flex-col gap-1">
              {recentFiles.map((file) => (
                <button
                  key={file.path}
                  className="welcome-link flex items-center gap-2"
                  onClick={() => openTab(file.path)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', padding: '4px 0', color: 'var(--fg-primary)', fontSize: 13, fontFamily: 'inherit' }}
                >
                  <span className={`codicon ${getFileIcon(file.name)}`} style={{ color: getFileIconColor(file.name) }} />
                  <span style={{ color: 'var(--fg-secondary)' }}>{file.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Walkthroughs */}
        <div style={{ width: '100%', marginTop: 32 }}>
          <h2 style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Walkthroughs
          </h2>
          <div className="flex gap-4">
            {['Get Started with VS Code: Web', 'Learn the Fundamentals', 'Boost your Productivity'].map((title) => (
              <div
                key={title}
                className="flex-1"
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: 12,
                  cursor: 'pointer',
                }}
              >
                <div className="flex items-center gap-2" style={{ marginBottom: 4 }}>
                  <span className="codicon codicon-book" style={{ color: 'var(--accent-blue)' }} />
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--fg-primary)' }}>{title}</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--accent-blue)', cursor: 'pointer' }}>Open</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EditorArea() {
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const closeTab = useAppStore((s) => s.closeTab);
  const updateTabContent = useAppStore((s) => s.updateTabContent);
  const setProblems = useAppStore((s) => s.setProblems);
  const showToast = useAppStore((s) => s.showToast);
  const theme = useAppStore((s) => s.theme);
  const installedExtensions = useAppStore((s) => s.installedExtensions);
  const problems = useAppStore((s) => s.problems);
  const [hoveredTab, setHoveredTab] = useState<string | null>(null);
  const openNewTab = useAppStore((s) => s.openNewTab);

  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof monaco | null>(null);
  const blameDecorationsRef = useRef<monaco.editor.IEditorDecorationsCollection | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevActiveTabIdRef = useRef<string | null>(null);

  const activeTab = useMemo(() => tabs.find((t) => t.id === activeTabId), [tabs, activeTabId]);

  const isPrettierInstalled = installedExtensions.includes('prettier');
  const isEslintInstalled = installedExtensions.includes('eslint');
  const isGitlensInstalled = installedExtensions.includes('gitlens');
  // live-server check omitted - handled via status bar
  void installedExtensions;

  const getMonacoTheme = useCallback(() => {
    switch (theme) {
      case 'vs': return 'vs';
      case 'solarized-dark': return 'vs-dark';
      case 'monokai': return 'vs-dark';
      case 'github': return 'vs';
      default: return 'vs-dark';
    }
  }, [theme]);

  // Handle editor change
  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (activeTabId && value !== undefined) {
        updateTabContent(activeTabId, value);
      }
    },
    [activeTabId, updateTabContent]
  );

  // Run ESLint diagnostics (debounced)
  const runESLintDiagnostics = useCallback(
    (code: string, language: string, filePath: string) => {
      if (!isEslintInstalled || !isESLintSupported(language)) return;

      const diagnostics = runESLint(code, language);

      // Convert to markers
      const markers = diagnostics.map((d) => ({
        severity:
          d.severity === 'error'
            ? monaco.MarkerSeverity.Error
            : monaco.MarkerSeverity.Warning,
        message: d.message,
        startLineNumber: d.line,
        startColumn: d.column,
        endLineNumber: d.line,
        endColumn: d.column + 20,
        source: 'eslint',
        code: d.rule,
      }));

      // Apply markers to model
      const editor = editorRef.current;
      if (editor) {
        const model = editor.getModel();
        if (model) {
          monaco.editor.setModelMarkers(model, 'eslint', markers);
        }
      }

      // Update problems in store (merge with existing non-eslint problems)
      const otherProblems = problems.filter((p) => p.source !== 'eslint');
      const newProblems = diagnosticsToProblems(diagnostics, filePath);
      setProblems([...otherProblems, ...newProblems]);
    },
    [isEslintInstalled, problems, setProblems]
  );

  // Debounced content change handler
  const handleContentChangeWithDebounce = useCallback(
    (value: string | undefined) => {
      handleEditorChange(value);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      if (activeTab && value !== undefined && isEslintInstalled) {
        debounceTimerRef.current = setTimeout(() => {
          runESLintDiagnostics(value, activeTab.language, activeTab.path);
        }, 500);
      }
    },
    [handleEditorChange, activeTab, isEslintInstalled, runESLintDiagnostics]
  );

  // Format with Prettier
  const handleFormat = useCallback(() => {
    if (!isPrettierInstalled || !editorRef.current || !activeTab) return;

    if (!isPrettierSupported(activeTab.language)) {
      showToast(`Prettier does not support ${activeTab.language}`);
      return;
    }

    const editor = editorRef.current;
    const model = editor.getModel();
    if (!model) return;

    const currentCode = model.getValue();
    const formatted = formatWithPrettier(currentCode, activeTab.language);

    if (formatted !== currentCode) {
      editor.executeEdits('prettier', [
        {
          range: model.getFullModelRange(),
          text: formatted,
        },
      ]);
      showToast('Formatted with Prettier');
    }
  }, [isPrettierInstalled, activeTab, showToast]);

  // Show GitLens blame annotations
  const showGitBlame = useCallback(
    (editor: monaco.editor.IStandaloneCodeEditor, filePath: string) => {
      if (!isGitlensInstalled) return;

      const model = editor.getModel();
      if (!model) return;

      const lineCount = model.getLineCount();
      const blame = getFileBlame(filePath, lineCount);
      const decorations = createBlameDecorations(blame, monaco);

      // Clear previous decorations
      if (blameDecorationsRef.current) {
        blameDecorationsRef.current.clear();
      }

      blameDecorationsRef.current = editor.createDecorationsCollection(decorations);
    },
    [isGitlensInstalled]
  );

  // Register HTTP language (done in onMount)

  // Handle editor mount
  const handleEditorMount = useCallback(
    (editor: monaco.editor.IStandaloneCodeEditor, monacoInstance: typeof monaco) => {
      editorRef.current = editor;
      monacoRef.current = monacoInstance;

      // Register HTTP language
      if (!monacoInstance.languages.getLanguages().some((l: any) => l.id === 'http')) {
        monacoInstance.languages.register({ id: 'http' });
        (monacoInstance.languages as any).setMonarchDefaults?.('http', {
          tokenizer: {
            root: [
              [/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\b/, 'keyword.http'],
              [/\bHTTP\/\d\.\d\b/, 'type.http'],
              [/\{\{.*?\}\}/, 'variable.http'],
              [/\b[A-Za-z][A-Za-z0-9-]*:\s*/, 'tag.http'],
              [/#.*$/, 'comment.http'],
              [/\/\/.*$/, 'comment.http'],
            ],
          },
        });
        // Fallback: use setMonarchTokensProvider if available
        try {
          monacoInstance.languages.setMonarchTokensProvider('http', {
            tokenizer: {
              root: [
                [/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\b/, 'keyword'],
                [/\bHTTP\/\d\.\d\b/, 'type'],
                [/\{\{.*?\}\}/, 'variable'],
                [/\b[A-Za-z][A-Za-z0-9-]*:\s*/, 'tag'],
                [/#.*$/, 'comment'],
                [/\/\/.*$/, 'comment'],
              ],
            },
          } as any);
        } catch {
          // Monarch tokens may already be registered
        }
      }

      // Add CSS for git blame
      if (!document.getElementById('git-blame-styles')) {
        const style = document.createElement('style');
        style.id = 'git-blame-styles';
        style.textContent = `
          .git-blame-annotation {
            color: #6E6E6E !important;
            font-size: 10px !important;
            font-style: italic !important;
            margin-left: 24px !important;
            pointer-events: auto !important;
          }
        `;
        document.head.appendChild(style);
      }

      // Register Cmd+S for save with Prettier
      editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyS, () => {
        const state = useAppStore.getState();
        const prettierInstalled = state.installedExtensions.includes('prettier');
        const currentTab = state.tabs.find((t) => t.id === state.activeTabId);

        if (prettierInstalled && currentTab && isPrettierSupported(currentTab.language)) {
          const model = editor.getModel();
          if (model) {
            const code = model.getValue();
            const formatted = formatWithPrettier(code, currentTab.language);
            if (formatted !== code) {
              editor.executeEdits('prettier', [
                {
                  range: model.getFullModelRange(),
                  text: formatted,
                },
              ]);
              // Update content in store
              state.updateTabContent(currentTab.id, formatted);
            }
          }
          state.showToast('Formatted with Prettier');
        }
        state.saveTab();
      });

      // Register Alt+Shift+F for format document
      editor.addCommand(
        monacoInstance.KeyMod.Alt | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyF,
        () => {
          handleFormat();
        }
      );

      // Debounced change for ESLint
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      editor.onDidChangeModelContent(() => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          const model = editor.getModel();
          if (!model) return;
          const code = model.getValue();
          const lang = model.getLanguageId();
          const filePath = currentTab?.path || '';
          if (isEslintInstalled && isESLintSupported(lang)) {
            const diagnostics = runESLint(code, lang);
            const markers = diagnostics.map((d) => ({
              severity:
                d.severity === 'error'
                  ? monacoInstance.MarkerSeverity.Error
                  : monacoInstance.MarkerSeverity.Warning,
              message: `${d.message} (${d.rule})`,
              startLineNumber: d.line,
              startColumn: d.column,
              endLineNumber: d.line,
              endColumn: d.column + 20,
              source: 'eslint',
              code: d.rule,
            }));
            monacoInstance.editor.setModelMarkers(model, 'eslint', markers);
            // Update problems
            const store = useAppStore.getState();
            const otherProblems = store.problems.filter((p) => p.source !== 'eslint');
            const newProblems = diagnosticsToProblems(diagnostics, filePath);
            store.setProblems([...otherProblems, ...newProblems]);
          }
        }, 500);
      });

      // Show git blame for current file
      const currentTab = useAppStore.getState().tabs.find(
        (t) => t.id === useAppStore.getState().activeTabId
      );
      if (currentTab && isGitlensInstalled) {
        showGitBlame(editor, currentTab.path);
      }

      editor.focus();
    },
    [handleFormat, isEslintInstalled, isGitlensInstalled, showGitBlame]
  );

  // Update blame annotations when tab changes
  useEffect(() => {
    if (
      activeTab &&
      editorRef.current &&
      monacoRef.current &&
      isGitlensInstalled &&
      prevActiveTabIdRef.current !== activeTabId
    ) {
      prevActiveTabIdRef.current = activeTabId;
      // Small delay to let the model settle
      const timer = setTimeout(() => {
        if (editorRef.current) {
          showGitBlame(editorRef.current, activeTab.path);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
    prevActiveTabIdRef.current = activeTabId;
  }, [activeTab, activeTabId, isGitlensInstalled, showGitBlame]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Detect if active tab is .http file → show REST Client panel
  const isHttpActive = activeTab ? isHttpFile(activeTab.path) : false;
  // Detect if active tab is HTML for Live Server (used in status bar)
  void isHTMLFile;

  if (tabs.length === 0) {
    return (
      <div className="flex-1 flex flex-col min-w-0" style={{ background: 'var(--bg-primary)' }}>
        <WelcomePage />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0" style={{ background: 'var(--bg-primary)' }}>
      {/* Tab Bar */}
      <div
        className="flex items-center shrink-0 overflow-hidden"
        style={{
          height: 35,
          background: 'var(--tab-inactive)',
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isHovered = tab.id === hoveredTab;
          return (
            <div
              key={tab.id}
              className="flex items-center shrink-0"
              style={{
                height: 35,
                minWidth: 120,
                maxWidth: 200,
                padding: '0 10px',
                background: isActive ? 'var(--tab-active)' : 'var(--tab-inactive)',
                borderBottom: isActive ? '1px solid var(--accent-blue)' : '1px solid transparent',
                cursor: 'pointer',
                gap: 6,
                borderRight: '1px solid var(--border)',
                transition: 'background 80ms',
              }}
              onClick={() => setActiveTab(tab.id)}
              onMouseEnter={() => setHoveredTab(tab.id)}
              onMouseLeave={() => setHoveredTab(null)}
            >
              <span className={`codicon ${getFileIcon(tab.name)}`} style={{ fontSize: 14, color: getFileIconColor(tab.name) }} />
              <span
                style={{
                  fontSize: 12,
                  color: isActive ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.name}
              </span>
              {tab.isDirty && (
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFFFFF', flexShrink: 0 }} />
              )}
              {(isActive || isHovered) && (
                <button
                  className="codicon codicon-close"
                  style={{
                    fontSize: 12,
                    color: 'var(--fg-secondary)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 2,
                    borderRadius: 3,
                  }}
                  onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-quaternary)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                />
              )}
            </div>
          );
        })}

        {/* New tab button */}
        <button
          className="flex items-center justify-center"
          title="New File"
          onClick={() => openNewTab()}
          style={{
            width: 28,
            height: 35,
            background: 'transparent',
            border: 'none',
            borderLeft: '1px solid var(--border)',
            color: 'var(--fg-secondary)',
            cursor: 'pointer',
          }}
        >
          <span className="codicon codicon-new-file" style={{ fontSize: 14 }} />
        </button>
      </div>

      {/* Breadcrumbs */}
      {activeTab && (
        <div
          className="flex items-center shrink-0"
          style={{
            height: 22,
            padding: '0 12px',
            background: 'var(--bg-primary)',
            borderBottom: '1px solid var(--border)',
            fontSize: 12,
            color: 'var(--fg-secondary)',
            gap: 4,
          }}
        >
          {activeTab.path.split('/').filter(Boolean).map((segment, i, arr) => (
            <span key={i} className="flex items-center">
              <span style={{ cursor: 'pointer' }}>{segment}</span>
              {i < arr.length - 1 && (
                <span style={{ margin: '0 4px', color: 'var(--fg-muted)' }}>&#8250;</span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Editor */}
      <div className="flex-1 min-w-0" style={{ overflow: 'hidden' }}>
        {isHttpActive ? (
          <RestClientPanel />
        ) : activeTab ? (
          <Editor
            key={activeTab.id}
            height="100%"
            language={activeTab.language}
            value={activeTab.content}
            theme={getMonacoTheme()}
            options={{
              readOnly: false,
              minimap: { enabled: true },
              lineNumbers: 'on',
              bracketPairColorization: { enabled: true },
              autoIndent: 'full',
              multiCursorModifier: 'ctrlCmd',
              fontSize: 14,
              fontFamily: "'Cascadia Code', 'SF Mono', Monaco, 'Courier New', monospace",
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              tabSize: 2,
              insertSpaces: true,
              renderWhitespace: 'selection',
              folding: true,
              automaticLayout: true,
              contextmenu: true,
              quickSuggestions: true,
              parameterHints: { enabled: true },
              suggestOnTriggerCharacters: true,
            }}
            onChange={handleContentChangeWithDebounce}
            onMount={handleEditorMount}
          />
        ) : null}
      </div>
    </div>
  );
}
