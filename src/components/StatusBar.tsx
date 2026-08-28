import { useState, useRef, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { isHTMLFile } from '@/extensions/liveServer';
import { formatWithPrettier, isPrettierSupported } from '@/extensions/prettier';

const LANGUAGES = [
  'TypeScript', 'JavaScript', 'Python', 'Go', 'Rust', 'Java', 'C++', 'C',
  'HTML', 'CSS', 'SCSS', 'JSON', 'Markdown', 'YAML', 'SQL', 'Shell',
  'Dockerfile', 'XML', 'GraphQL', 'Lua', 'Ruby', 'PHP', 'Plain Text',
  'HTTP', 'React', 'Vue',
];

const LANGUAGE_MAP: Record<string, string> = {
  'TypeScript': 'typescript',
  'JavaScript': 'javascript',
  'Python': 'python',
  'Go': 'go',
  'Rust': 'rust',
  'Java': 'java',
  'C++': 'cpp',
  'C': 'c',
  'HTML': 'html',
  'CSS': 'css',
  'SCSS': 'scss',
  'JSON': 'json',
  'Markdown': 'markdown',
  'YAML': 'yaml',
  'SQL': 'sql',
  'Shell': 'shell',
  'Dockerfile': 'dockerfile',
  'XML': 'xml',
  'GraphQL': 'graphql',
  'Lua': 'lua',
  'Ruby': 'ruby',
  'PHP': 'php',
  'Plain Text': 'plaintext',
  'HTTP': 'http',
  'React': 'javascriptreact',
  'Vue': 'html',
};

export default function StatusBar() {
  const problems = useAppStore((s) => s.problems);
  const currentBranch = useAppStore((s) => s.currentBranch);
  const currentBranches = useAppStore((s) => s.branches);
  const setCurrentBranch = useAppStore((s) => s.setCurrentBranch);
  const setActivePanelTab = useAppStore((s) => s.setActivePanelTab);
  const showToast = useAppStore((s) => s.showToast);
  const activeTab = useAppStore((s) => s.tabs.find((t) => t.id === s.activeTabId));
  const installedExtensions = useAppStore((s) => s.installedExtensions);
  // Extension state from store

  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const branchRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  const isPrettierInstalled = installedExtensions.includes('prettier');
  const isLiveServerInstalled = installedExtensions.includes('live-server');

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  const isHTML = activeTab ? isHTMLFile(activeTab.path) : false;

  const handleErrorClick = useCallback(() => {
    setActivePanelTab('problems');
  }, [setActivePanelTab]);

  const handleWarningClick = useCallback(() => {
    setActivePanelTab('problems');
  }, [setActivePanelTab]);

  // Handle Prettier format
  const handlePrettierClick = useCallback(() => {
    if (!isPrettierInstalled) {
      showToast('Prettier extension is not installed');
      return;
    }
    if (!activeTab) {
      showToast('No active file to format');
      return;
    }
    if (!isPrettierSupported(activeTab.language)) {
      showToast(`Prettier does not support ${activeTab.language}`);
      return;
    }

    const currentContent = activeTab.content || '';
    const formatted = formatWithPrettier(currentContent, activeTab.language);

    if (formatted !== currentContent) {
      // Update the active tab content through the store
      const store = useAppStore.getState();
      store.updateTabContent(activeTab.id, formatted);
    }

    showToast('Formatted with Prettier');
  }, [isPrettierInstalled, activeTab, showToast]);

  // Handle Go Live
  const handleGoLive = useCallback(() => {
    if (!isLiveServerInstalled) {
      showToast('Live Server extension is not installed');
      return;
    }
    if (!isHTML || !activeTab) {
      showToast('Open an HTML file to use Live Server');
      return;
    }
    setActivePanelTab('preview');
    showToast('Live Server preview opened');
  }, [isLiveServerInstalled, isHTML, activeTab, setActivePanelTab, showToast]);

  // Handle language change
  const handleLanguageChange = useCallback(
    (lang: string) => {
      if (!activeTab) return;
      // Language change would use: LANGUAGE_MAP[lang] || lang.toLowerCase()
      showToast(`Language mode: ${lang}`);
    },
    [activeTab, showToast]
  );

  // Get current language display name
  const currentLanguage = activeTab
    ? (() => {
        const lang = activeTab.language;
        const entry = Object.entries(LANGUAGE_MAP).find(([, v]) => v === lang);
        return entry ? entry[0] : lang.charAt(0).toUpperCase() + lang.slice(1);
      })()
    : 'TypeScript';

  return (
    <div
      className="flex items-center justify-between select-none"
      style={{
        height: 22,
        background: 'var(--status-bar-bg)',
        color: 'var(--status-bar-fg)',
        fontSize: 12,
        padding: '0 0',
        flexShrink: 0,
      }}
    >
      {/* Left side */}
      <div className="flex items-center h-full">
        {/* Remote indicator */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
          onClick={() => showToast('Remote: master')}
        >
          <span style={{ fontSize: 11 }}>&lt;&gt;</span>
          <span>master</span>
        </div>

        {/* Branch */}
        <div
          ref={branchRef}
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4, position: 'relative' }}
          onClick={() => setShowBranchMenu(!showBranchMenu)}
        >
          <span className="codicon codicon-git-branch" style={{ fontSize: 12 }} />
          <span>{currentBranch}</span>

          {showBranchMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                left: 0,
                width: 200,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.36)',
                zIndex: 100,
                padding: '4px 0',
                marginBottom: 4,
              }}
            >
              {currentBranches.map((branch) => (
                <div
                  key={branch}
                  className="flex items-center"
                  style={{
                    height: 24,
                    padding: '0 12px',
                    gap: 6,
                    cursor: 'pointer',
                    fontWeight: branch === currentBranch ? 700 : 400,
                    color: 'var(--fg-primary)',
                  }}
                  onClick={(e) => { e.stopPropagation(); setCurrentBranch(branch); setShowBranchMenu(false); showToast(`Switched to ${branch}`); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  {branch === currentBranch && <span className="codicon codicon-check" style={{ fontSize: 12 }} />}
                  <span>{branch}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Errors */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
          onClick={handleErrorClick}
        >
          <span className="codicon codicon-error" style={{ fontSize: 12, color: errorCount > 0 ? '#F14C4C' : 'inherit' }} />
          <span>{errorCount}</span>
        </div>

        {/* Warnings */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
          onClick={handleWarningClick}
        >
          <span className="codicon codicon-warning" style={{ fontSize: 12, color: warningCount > 0 ? '#CCA700' : 'inherit' }} />
          <span>{warningCount}</span>
        </div>

        {/* Cursor position */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
          onClick={() => showToast('Go to Line dialog')}
        >
          <span>Ln 1, Col 1</span>
        </div>

        {/* Indentation */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
          onClick={() => showToast('Spaces: 2')}
        >
          <span>Spaces: 2</span>
        </div>

        {/* Encoding */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
        >
          <span>UTF-8</span>
        </div>

        {/* Line ending */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4 }}
        >
          <span>LF</span>
        </div>

        {/* Language mode selector */}
        <div
          ref={langRef}
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4, position: 'relative' }}
          onClick={() => setShowLangMenu(!showLangMenu)}
        >
          <span>{currentLanguage}</span>

          {showLangMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                left: 0,
                width: 200,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.36)',
                zIndex: 100,
                padding: '4px 0',
                marginBottom: 4,
                maxHeight: 400,
                overflow: 'auto',
              }}
            >
              {LANGUAGES.map((lang) => (
                <div
                  key={lang}
                  className="flex items-center"
                  style={{
                    height: 24,
                    padding: '0 12px',
                    gap: 6,
                    cursor: 'pointer',
                    color: 'var(--fg-primary)',
                    fontSize: 12,
                    fontWeight: lang === currentLanguage ? 700 : 400,
                  }}
                  onClick={(e) => { e.stopPropagation(); handleLanguageChange(lang); setShowLangMenu(false); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  {lang === currentLanguage && <span className="codicon codicon-check" style={{ fontSize: 12 }} />}
                  <span>{lang}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prettier button */}
        <div
          className="flex items-center status-bar-item"
          style={{
            padding: '0 8px',
            height: '100%',
            cursor: 'pointer',
            gap: 4,
            color: isPrettierInstalled ? 'var(--status-bar-fg)' : 'rgba(255,255,255,0.4)',
          }}
          onClick={handlePrettierClick}
          title={isPrettierInstalled ? 'Format with Prettier' : 'Prettier not installed'}
        >
          <span className="codicon codicon-symbol-color" style={{ fontSize: 12 }} />
          <span>Prettier</span>
        </div>

        {/* Go Live button (shown when HTML + Live Server) */}
        {isHTML && isLiveServerInstalled && (
          <div
            className="flex items-center status-bar-item"
            style={{ padding: '0 8px', height: '100%', cursor: 'pointer', gap: 4, color: '#89D185' }}
            onClick={handleGoLive}
            title="Open with Live Server"
          >
            <span className="codicon codicon-radio-tower" style={{ fontSize: 12 }} />
            <span>Go Live</span>
          </div>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center h-full">
        {/* Notifications */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer' }}
          onClick={() => showToast('No notifications')}
        >
          <span className="codicon codicon-bell" style={{ fontSize: 14 }} />
        </div>

        {/* Feedback */}
        <div
          className="flex items-center status-bar-item"
          style={{ padding: '0 8px', height: '100%', cursor: 'pointer' }}
          onClick={() => showToast('Feedback: Coming soon')}
        >
          <span className="codicon codicon-feedback" style={{ fontSize: 14 }} />
        </div>
      </div>
    </div>
  );
}
