import { useState, useEffect, useRef, useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';

interface Command {
  id: string;
  label: string;
  category: string;
  icon: string;
  shortcut?: string;
  action: () => void;
}

export default function CommandPalette() {
  const commandPaletteOpen = useAppStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const quickOpenOpen = useAppStore((s) => s.quickOpenOpen);
  const setQuickOpenOpen = useAppStore((s) => s.setQuickOpenOpen);
  const openNewTab = useAppStore((s) => s.openNewTab);
  const saveTab = useAppStore((s) => s.saveTab);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const togglePanel = useAppStore((s) => s.togglePanel);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const setActivePanelTab = useAppStore((s) => s.setActivePanelTab);
  const closeAllTabs = useAppStore((s) => s.closeAllTabs);
  const showToast = useAppStore((s) => s.showToast);
  const openTab = useAppStore((s) => s.openTab);

  const isOpen = commandPaletteOpen || quickOpenOpen;
  const isQuickOpen = quickOpenOpen && !commandPaletteOpen;
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = useMemo(() => [
    { id: 'new-file', label: 'New File...', category: 'File', icon: 'codicon-new-file', shortcut: 'Ctrl+N', action: () => openNewTab() },
    { id: 'save', label: 'Save', category: 'File', icon: 'codicon-save', shortcut: 'Ctrl+S', action: () => saveTab() },
    { id: 'save-all', label: 'Save All', category: 'File', icon: 'codicon-save-all', action: () => { saveTab(); showToast('All files saved'); } },
    { id: 'close-all', label: 'Close All Tabs', category: 'File', icon: 'codicon-close-all', action: closeAllTabs },
    { id: 'toggle-sidebar', label: 'Toggle Sidebar', category: 'View', icon: 'codicon-layout-sidebar-left', shortcut: 'Ctrl+B', action: toggleSidebar },
    { id: 'toggle-panel', label: 'Toggle Panel', category: 'View', icon: 'codicon-layout-panel', shortcut: 'Ctrl+J', action: togglePanel },
    { id: 'explorer', label: 'Explorer', category: 'View', icon: 'codicon-files', shortcut: 'Ctrl+Shift+E', action: () => setActiveView('explorer') },
    { id: 'search', label: 'Search', category: 'View', icon: 'codicon-search', shortcut: 'Ctrl+Shift+F', action: () => setActiveView('search') },
    { id: 'scm', label: 'Source Control', category: 'View', icon: 'codicon-source-control', shortcut: 'Ctrl+Shift+G', action: () => setActiveView('scm') },
    { id: 'run', label: 'Run and Debug', category: 'View', icon: 'codicon-debug-alt', shortcut: 'Ctrl+Shift+D', action: () => setActiveView('run') },
    { id: 'extensions', label: 'Extensions', category: 'View', icon: 'codicon-extensions', shortcut: 'Ctrl+Shift+X', action: () => setActiveView('extensions') },
    { id: 'terminal', label: 'Terminal', category: 'View', icon: 'codicon-terminal', shortcut: 'Ctrl+`', action: () => setActivePanelTab('terminal') },
    { id: 'problems', label: 'Problems', category: 'View', icon: 'codicon-warning', shortcut: 'Ctrl+Shift+M', action: () => setActivePanelTab('problems') },
    { id: 'output', label: 'Output', category: 'View', icon: 'codicon-output', shortcut: 'Ctrl+Shift+U', action: () => setActivePanelTab('output') },
    { id: 'debug-console', label: 'Debug Console', category: 'View', icon: 'codicon-bug', shortcut: 'Ctrl+Shift+Y', action: () => setActivePanelTab('debug') },
    { id: 'theme', label: 'Color Theme', category: 'Preferences', icon: 'codicon-color-mode', shortcut: 'Ctrl+K Ctrl+T', action: () => showToast('Theme selector - Coming soon') },
    { id: 'settings', label: 'Settings', category: 'Preferences', icon: 'codicon-gear', shortcut: 'Ctrl+,', action: () => showToast('Settings - Coming soon') },
  ], [openNewTab, saveTab, toggleSidebar, togglePanel, setActiveView, setActivePanelTab, closeAllTabs, showToast]);

  const recentFiles = useMemo(() => [
    { path: '/workspace/src/App.tsx', name: 'App.tsx' },
    { path: '/workspace/src/main.tsx', name: 'main.tsx' },
    { path: '/workspace/package.json', name: 'package.json' },
    { path: '/workspace/README.md', name: 'README.md' },
    { path: '/workspace/tsconfig.json', name: 'tsconfig.json' },
    { path: '/workspace/vite.config.ts', name: 'vite.config.ts' },
  ], []);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    if (isQuickOpen) {
      return recentFiles.filter((f) => f.name.toLowerCase().includes(q));
    }
    return commands.filter((c) =>
      c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
  }, [query, isQuickOpen, commands, recentFiles]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
      setQuickOpenOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isQuickOpen && filteredItems.length > 0 && 'path' in filteredItems[selectedIndex]) {
        const item = filteredItems[selectedIndex] as { path: string };
        openTab(item.path);
        setQuickOpenOpen(false);
      } else if (!isQuickOpen && filteredItems.length > 0 && 'action' in filteredItems[selectedIndex]) {
        const item = filteredItems[selectedIndex] as Command;
        item.action();
        setCommandPaletteOpen(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
      }}
      onClick={() => {
        setCommandPaletteOpen(false);
        setQuickOpenOpen(false);
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 600,
          maxHeight: '70vh',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          boxShadow: '0 0 8px 2px rgba(0,0,0,0.36), 0 4px 16px rgba(0,0,0,0.24)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div
          className="flex items-center"
          style={{
            height: 38,
            padding: '0 12px',
            borderBottom: '1px solid var(--border)',
            gap: 8,
          }}
        >
          {!isQuickOpen && <span className="codicon codicon-chevron-right" style={{ color: 'var(--fg-muted)', fontSize: 14 }} />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isQuickOpen ? 'Search files by name' : 'Type the name of a command to run.'}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--fg-primary)',
              fontSize: 14,
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Results */}
        <div className="overflow-auto" style={{ maxHeight: 'calc(70vh - 38px)' }}>
          {query.trim() === '' && !isQuickOpen && (
            <div style={{ padding: '8px 16px' }}>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                recently used
              </div>
              {commands.slice(0, 5).map((cmd, i) => (
                <div
                  key={cmd.id}
                  className="flex items-center"
                  style={{
                    height: 28,
                    padding: '4px 16px',
                    gap: 8,
                    cursor: 'pointer',
                    background: i === 0 ? 'var(--highlight-active)' : 'transparent',
                  }}
                  onClick={() => { cmd.action(); setCommandPaletteOpen(false); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <span className={`codicon ${cmd.icon}`} style={{ fontSize: 16, color: 'var(--fg-secondary)' }} />
                  <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1 }}>{cmd.category}: {cmd.label}</span>
                  {cmd.shortcut && <span style={{ fontSize: 12, color: 'var(--fg-secondary)' }}>{cmd.shortcut}</span>}
                </div>
              ))}
            </div>
          )}

          {query.trim() === '' && isQuickOpen && (
            <div style={{ padding: '8px 16px' }}>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                recently opened
              </div>
              {recentFiles.map((file, i) => (
                <div
                  key={file.path}
                  className="flex items-center"
                  style={{
                    height: 28,
                    padding: '4px 16px',
                    gap: 8,
                    cursor: 'pointer',
                    background: i === selectedIndex ? 'var(--highlight-active)' : 'transparent',
                  }}
                  onClick={() => { openTab(file.path); setQuickOpenOpen(false); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <span className="codicon codicon-file" style={{ fontSize: 16, color: 'var(--fg-secondary)' }} />
                  <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1 }}>{file.name}</span>
                  <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>{file.path}</span>
                </div>
              ))}
            </div>
          )}

          {query.trim() !== '' && filteredItems.length === 0 && (
            <div style={{ padding: '16px', textAlign: 'center', color: 'var(--fg-muted)', fontSize: 13 }}>
              No results found
            </div>
          )}

          {query.trim() !== '' && filteredItems.length > 0 && (
            <div>
              {isQuickOpen
                ? (filteredItems as typeof recentFiles).map((file, i) => (
                    <div
                      key={file.path}
                      className="flex items-center"
                      style={{
                        height: 28,
                        padding: '4px 16px',
                        gap: 8,
                        cursor: 'pointer',
                        background: i === selectedIndex ? 'var(--highlight-active)' : 'transparent',
                      }}
                      onClick={() => { openTab(file.path); setQuickOpenOpen(false); }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    >
                      <span className="codicon codicon-file" style={{ fontSize: 16, color: 'var(--fg-secondary)' }} />
                      <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1 }}>{file.name}</span>
                      <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>{file.path}</span>
                    </div>
                  ))
                : (filteredItems as Command[]).map((cmd, i) => (
                    <div
                      key={cmd.id}
                      className="flex items-center"
                      style={{
                        height: 28,
                        padding: '4px 16px',
                        gap: 8,
                        cursor: 'pointer',
                        background: i === selectedIndex ? 'var(--highlight-active)' : 'transparent',
                      }}
                      onClick={() => { cmd.action(); setCommandPaletteOpen(false); }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    >
                      <span className={`codicon ${cmd.icon}`} style={{ fontSize: 16, color: 'var(--fg-secondary)' }} />
                      <span style={{ fontSize: 13, color: 'var(--fg-primary)', flex: 1 }}>{cmd.category}: {cmd.label}</span>
                      {cmd.shortcut && <span style={{ fontSize: 12, color: 'var(--fg-secondary)' }}>{cmd.shortcut}</span>}
                    </div>
                  ))
              }
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
