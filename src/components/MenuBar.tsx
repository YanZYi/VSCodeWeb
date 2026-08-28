import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';

interface MenuItem {
  label: string;
  action?: () => void;
  accelerator?: string;
  separator?: boolean;
  disabled?: boolean;
  label2?: string;
}

interface Menu {
  label: string;
  items: MenuItem[];
}

export default function MenuBar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const store = useAppStore();

  const handleAction = useCallback((action?: () => void) => {
    if (action) {
      action();
    }
    setOpenMenu(null);
  }, []);

  const menus: Menu[] = [
    {
      label: 'File',
      items: [
        { label: 'New File...', action: () => store.openNewTab(), accelerator: 'Ctrl+N' },
        { label: 'New Window...', action: () => store.showToast('Not available in web version') },
        { separator: true, label: '' },
        { label: 'Open Folder...', action: () => store.showToast('Open Folder dialog'), accelerator: 'Ctrl+K Ctrl+O' },
        { label: 'Open Recent', action: () => store.showToast('Open Recent'), accelerator: '' },
        { separator: true, label: '' },
        { label: 'Save', action: () => store.saveTab(), accelerator: 'Ctrl+S' },
        { label: 'Save As...', action: () => store.showToast('Save As dialog'), accelerator: 'Ctrl+Shift+S' },
        { label: 'Save All', action: () => store.saveAllTabs(), accelerator: 'Ctrl+K S' },
        { separator: true, label: '' },
        { label: 'Auto Save', action: () => store.showToast('Auto Save toggled') },
        { separator: true, label: '' },
        { label: 'Exit', action: () => store.showToast('Exit dialog') },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', action: () => store.showToast('Undo'), accelerator: 'Ctrl+Z' },
        { label: 'Redo', action: () => store.showToast('Redo'), accelerator: 'Ctrl+Shift+Z' },
        { separator: true, label: '' },
        { label: 'Cut', accelerator: 'Ctrl+X', label2: '' },
        { label: 'Copy', accelerator: 'Ctrl+C', label2: '' },
        { label: 'Paste', accelerator: 'Ctrl+V', label2: '' },
        { separator: true, label: '' },
        { label: 'Find', action: () => store.showToast('Find widget opened'), accelerator: 'Ctrl+F' },
        { label: 'Replace', action: () => store.showToast('Replace widget opened'), accelerator: 'Ctrl+H' },
        { label: 'Find in Files', action: () => { store.setActiveView('search'); }, accelerator: 'Ctrl+Shift+F' },
        { separator: true, label: '' },
        { label: 'Toggle Line Comment', action: () => store.showToast('Line comment toggled'), accelerator: 'Ctrl+/' },
      ],
    },
    {
      label: 'Selection',
      items: [
        { label: 'Select All', accelerator: 'Ctrl+A', label2: '' },
        { separator: true, label: '' },
        { label: 'Copy Line Up', action: () => store.showToast('Line copied up'), accelerator: 'Alt+Shift+Up' },
        { label: 'Copy Line Down', action: () => store.showToast('Line copied down'), accelerator: 'Alt+Shift+Down' },
        { label: 'Move Line Up', action: () => store.showToast('Line moved up'), accelerator: 'Alt+Up' },
        { label: 'Move Line Down', action: () => store.showToast('Line moved down'), accelerator: 'Alt+Down' },
        { separator: true, label: '' },
        { label: 'Add Cursor Above', accelerator: 'Alt+Ctrl+Up', label2: '' },
        { label: 'Add Cursor Below', accelerator: 'Alt+Ctrl+Down', label2: '' },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Command Palette...', action: () => store.setCommandPaletteOpen(true), accelerator: 'Ctrl+Shift+P' },
        { separator: true, label: '' },
        { label: 'Appearance', label2: '', separator: false },
        { label: '  Toggle Sidebar', action: () => store.toggleSidebar(), accelerator: 'Ctrl+B' },
        { label: '  Toggle Panel', action: () => store.togglePanel(), accelerator: 'Ctrl+J' },
        { label: '  Toggle Status Bar', action: () => store.showToast('Status bar toggled') },
        { separator: true, label: '' },
        { label: 'Explorer', action: () => store.setActiveView('explorer'), accelerator: 'Ctrl+Shift+E' },
        { label: 'Search', action: () => store.setActiveView('search'), accelerator: 'Ctrl+Shift+F' },
        { label: 'Source Control', action: () => store.setActiveView('scm'), accelerator: 'Ctrl+Shift+G' },
        { label: 'Run and Debug', action: () => store.setActiveView('run'), accelerator: 'Ctrl+Shift+D' },
        { label: 'Extensions', action: () => store.setActiveView('extensions'), accelerator: 'Ctrl+Shift+X' },
      ],
    },
    {
      label: 'Go',
      items: [
        { label: 'Back', label2: '' },
        { label: 'Forward', label2: '' },
        { separator: true, label: '' },
        { label: 'Go to File...', action: () => store.setQuickOpenOpen(true), accelerator: 'Ctrl+P' },
        { label: 'Go to Line/Column...', accelerator: 'Ctrl+G', label2: '' },
      ],
    },
    {
      label: 'Run',
      items: [
        { label: 'Start Debugging', action: () => { store.setActivePanelTab('terminal'); store.showToast('Debugging started'); }, accelerator: 'F5' },
        { label: 'Run Without Debugging', action: () => store.showToast('Running...'), accelerator: 'Ctrl+F5' },
        { label: 'Stop Debugging', accelerator: 'Shift+F5', label2: '' },
        { separator: true, label: '' },
        { label: 'Toggle Breakpoint', accelerator: 'F9', label2: '' },
      ],
    },
    {
      label: 'Terminal',
      items: [
        { label: 'New Terminal', action: () => { store.setActivePanelTab('terminal'); store.createTerminalTab(); } },
        { label: 'Split Terminal', action: () => store.showToast('Terminal split') },
        { separator: true, label: '' },
        { label: 'Run Task...', action: () => store.showToast('Run Task') },
        { label: 'Run Build Task', action: () => store.showToast('Build started...') },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'Welcome', action: () => store.closeAllTabs() },
        { label: 'Show All Commands', action: () => store.setCommandPaletteOpen(true), accelerator: 'Ctrl+Shift+P' },
        { separator: true, label: '' },
        { label: 'Documentation', action: () => store.showToast('Opening documentation...') },
        { label: 'Keyboard Shortcuts Reference', action: () => store.showToast('Keyboard shortcuts') },
        { separator: true, label: '' },
        { label: 'About', action: () => store.showToast('VS Code Web Clone v1.0.0') },
      ],
    },
  ];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    if (openMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [openMenu]);

  return (
    <div
      ref={menuRef}
      className="flex items-center select-none"
      style={{
        height: 30,
        background: 'var(--activity-bar-bg)',
        borderBottom: '1px solid var(--border)',
        padding: '0 8px',
      }}
    >
      {menus.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            className="menu-bar-item"
            style={{
              padding: '4px 10px',
              fontSize: 13,
              color: openMenu === menu.label ? 'white' : '#CCCCCC',
              background: openMenu === menu.label ? 'var(--highlight-active)' : 'transparent',
              border: 'none',
              cursor: 'pointer',
              borderRadius: 4,
              fontFamily: 'inherit',
            }}
            onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
            onMouseEnter={() => { if (openMenu) setOpenMenu(menu.label); }}
          >
            {menu.label}
          </button>

          {openMenu === menu.label && (
            <div
              className="menu-dropdown"
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                minWidth: 220,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.36)',
                zIndex: 100,
                padding: '4px 0',
              }}
            >
              {menu.items.map((item, idx) =>
                item.separator ? (
                  <div
                    key={idx}
                    style={{ height: 1, background: 'var(--border)', margin: '4px 0' }}
                  />
                ) : (
                  <button
                    key={idx}
                    className="menu-dropdown-item"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '4px 16px 4px 28px',
                      fontSize: 13,
                      color: item.disabled ? 'var(--fg-muted)' : 'var(--fg-primary)',
                      background: 'transparent',
                      border: 'none',
                      cursor: item.disabled ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                      fontFamily: 'inherit',
                      whiteSpace: 'nowrap',
                    }}
                    onClick={() => handleAction(item.action)}
                    disabled={item.disabled}
                    onMouseEnter={(e) => {
                      if (!item.disabled) (e.currentTarget as HTMLElement).style.background = 'var(--highlight-active)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                  >
                    <span>{item.label}</span>
                    {item.accelerator && (
                      <span style={{ marginLeft: 24, fontSize: 12, color: 'var(--fg-secondary)' }}>
                        {item.accelerator}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
