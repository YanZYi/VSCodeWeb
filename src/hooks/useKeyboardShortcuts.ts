import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';

export default function useKeyboardShortcuts() {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const meta = e.metaKey || e.ctrlKey;
      const shift = e.shiftKey;
      const alt = e.altKey;
      const key = e.key.toLowerCase();

      // Don't trigger shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
        // But still handle global shortcuts like Cmd+S, Cmd+W
        if (!meta) return;
      }

      const store = useAppStore.getState();

      // Cmd+Shift+P / F1 - Command Palette
      if (meta && shift && key === 'p') {
        e.preventDefault();
        store.setCommandPaletteOpen(true);
        store.setQuickOpenOpen(false);
        return;
      }

      // Cmd+P - Quick Open
      if (meta && !shift && key === 'p') {
        e.preventDefault();
        store.setQuickOpenOpen(true);
        store.setCommandPaletteOpen(false);
        return;
      }

      // Cmd+N / Cmd+T - New File
      if (meta && !shift && (key === 'n' || key === 't')) {
        e.preventDefault();
        store.openNewTab();
        return;
      }

      // Cmd+S - Save
      if (meta && !shift && key === 's') {
        e.preventDefault();
        store.saveTab();
        return;
      }

      // Cmd+Shift+S - Save As
      if (meta && shift && key === 's') {
        e.preventDefault();
        store.showToast('Save As dialog');
        return;
      }

      // Cmd+W - Close Tab
      if (meta && !shift && key === 'w') {
        e.preventDefault();
        const state = store;
        if (state.activeTabId) {
          state.closeTab(state.activeTabId);
        }
        return;
      }

      // Cmd+B - Toggle Sidebar
      if (meta && !shift && key === 'b') {
        e.preventDefault();
        store.toggleSidebar();
        return;
      }

      // Cmd+J - Toggle Panel
      if (meta && !shift && key === 'j') {
        e.preventDefault();
        store.togglePanel();
        return;
      }

      // Cmd+Shift+E - Explorer
      if (meta && shift && key === 'e') {
        e.preventDefault();
        store.setActiveView('explorer');
        return;
      }

      // Cmd+Shift+F - Search
      if (meta && shift && key === 'f') {
        e.preventDefault();
        store.setActiveView('search');
        return;
      }

      // Cmd+Shift+G - SCM
      if (meta && shift && key === 'g') {
        e.preventDefault();
        store.setActiveView('scm');
        return;
      }

      // Cmd+Shift+D - Run & Debug
      if (meta && shift && key === 'd') {
        e.preventDefault();
        store.setActiveView('run');
        return;
      }

      // Cmd+Shift+X - Extensions
      if (meta && shift && key === 'x') {
        e.preventDefault();
        store.setActiveView('extensions');
        return;
      }

      // Cmd+Shift+M - Problems
      if (meta && shift && key === 'm') {
        e.preventDefault();
        store.setActivePanelTab('problems');
        return;
      }

      // Cmd+Shift+U - Output
      if (meta && shift && key === 'u') {
        e.preventDefault();
        store.setActivePanelTab('output');
        return;
      }

      // Cmd+Shift+Y - Debug Console
      if (meta && shift && key === 'y') {
        e.preventDefault();
        store.setActivePanelTab('debug');
        return;
      }

      // Cmd+K - Chord key (Cmd+K Cmd+T for theme)
      if (meta && !shift && key === 'k') {
        e.preventDefault();
        // Wait for next key
        const handler = (e2: KeyboardEvent) => {
          if (e2.metaKey || e2.ctrlKey) {
            const k2 = e2.key.toLowerCase();
            if (k2 === 't') {
              e2.preventDefault();
              store.showToast('Theme selector - Coming soon');
            } else if (k2 === 's') {
              e2.preventDefault();
              store.showToast('Keyboard shortcuts - Coming soon');
            } else if (k2 === 'w') {
              e2.preventDefault();
              store.closeAllTabs();
            }
          }
          document.removeEventListener('keydown', handler);
        };
        document.addEventListener('keydown', handler);
        return;
      }

      // Cmd+\ - Split Editor
      if (meta && key === '\\') {
        e.preventDefault();
        store.splitEditor();
        store.showToast('Editor split');
        return;
      }

      // Cmd+1/2/3 - Focus editor group
      if (meta && !shift && (key === '1' || key === '2' || key === '3')) {
        e.preventDefault();
        store.showToast(`Focus editor group ${key}`);
        return;
      }

      // Cmd+Enter - Insert line below
      if (meta && !shift && key === 'enter') {
        e.preventDefault();
        return;
      }

      // Cmd+Shift+Enter - Insert line above
      if (meta && shift && key === 'enter') {
        e.preventDefault();
        return;
      }

      // Alt+Up/Down - Move line
      if (alt && !shift && (key === 'arrowup' || key === 'arrowdown')) {
        e.preventDefault();
        return;
      }

      // Alt+Shift+Up/Down - Copy line
      if (alt && shift && (key === 'arrowup' || key === 'arrowdown')) {
        e.preventDefault();
        return;
      }

      // Cmd+]/[ - Indent/outdent
      if (meta && (key === ']' || key === '[')) {
        e.preventDefault();
        return;
      }

      // Cmd+, - Settings
      if (meta && key === ',') {
        e.preventDefault();
        store.showToast('Settings - Coming soon');
        return;
      }

      // F5 - Start Debugging
      if (key === 'f5') {
        e.preventDefault();
        store.setActivePanelTab('terminal');
        store.showToast('Debugging started');
        return;
      }

      // Escape - Close panels/modals
      if (key === 'escape') {
        store.setCommandPaletteOpen(false);
        store.setQuickOpenOpen(false);
        return;
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
}
