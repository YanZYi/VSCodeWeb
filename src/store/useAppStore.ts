import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { FileNode, EditorTab, Problem, GitCommit, ThemeName, ActivityView, PanelTab, TerminalTab } from '@/types';
import { demoFiles, fileContents, getLanguageFromPath } from '@/lib/demoFiles';
import { persistence } from '@/lib/persistence';

let untitledCounter = 0;

function getUntitledName(): string {
  untitledCounter += 1;
  return `Untitled-${untitledCounter}`;
}

interface EditorGroup {
  id: string;
  activeTabId: string | null;
}

interface AppState {
  theme: ThemeName;
  activeView: ActivityView;
  sidebarVisible: boolean;
  sidebarWidth: number;
  panelVisible: boolean;
  panelHeight: number;
  activePanelTab: PanelTab;
  tabs: EditorTab[];
  activeTabId: string | null;
  editorGroups: EditorGroup[];
  activeGroupId: string | null;
  files: FileNode[];
  fileContents: Record<string, string>;
  installedExtensions: string[];
  gitCommits: GitCommit[];
  currentBranch: string;
  branches: string[];
  problems: Problem[];
  settings: Record<string, unknown>;
  commandPaletteOpen: boolean;
  quickOpenOpen: boolean;
  toast: { message: string; visible: boolean } | null;
  terminalTabs: TerminalTab[];
  activeTerminalId: string | null;

  // Actions
  openTab: (path: string) => void;
  openNewTab: (name?: string) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void;
  saveTab: (tabId?: string) => void;
  saveAllTabs: () => void;
  setTheme: (theme: ThemeName) => void;
  setActiveView: (view: ActivityView) => void;
  toggleSidebar: () => void;
  togglePanel: () => void;
  setActivePanelTab: (tab: PanelTab) => void;
  setPanelHeight: (height: number) => void;
  setSidebarWidth: (width: number) => void;
  createFile: (path: string, name: string) => void;
  deleteFile: (path: string) => void;
  renameFile: (oldPath: string, newName: string) => void;
  toggleFolder: (path: string) => void;
  installExtension: (id: string) => void;
  uninstallExtension: (id: string) => void;
  setProblems: (problems: Problem[]) => void;
  setCurrentBranch: (branch: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setQuickOpenOpen: (open: boolean) => void;
  showToast: (message: string) => void;
  hideToast: () => void;
  setSettings: (settings: Record<string, unknown>) => void;
  splitEditor: () => void;
  closeAllTabs: () => void;
  addGitCommit: (message: string) => void;
  persistState: () => void;
  createTerminalTab: () => void;
  closeTerminalTab: (id: string) => void;
  setActiveTerminal: (id: string) => void;
  updateTerminalHistory: (id: string, history: { type: string; content: string }[]) => void;
  updateTerminalCwd: (id: string, cwd: string) => void;
  appendTerminalCommand: (id: string, cmd: string) => void;
}

const initialProblems: Problem[] = [
  {
    id: '1',
    severity: 'warning',
    message: "'React' is defined but never used",
    file: 'src/App.tsx',
    line: 1,
    column: 8,
    source: 'eslint',
    code: '@typescript-eslint/no-unused-vars',
  },
  {
    id: '2',
    severity: 'warning',
    message: "'useState' is defined but never used",
    file: 'src/hooks/useCounter.ts',
    line: 1,
    column: 10,
    source: 'eslint',
    code: '@typescript-eslint/no-unused-vars',
  },
];

const initialGitCommits: GitCommit[] = [
  { hash: 'a1b2c3d', message: 'Initial commit', author: 'Developer', date: '2024-01-10', branch: 'main' },
  { hash: 'e4f5g6h', message: 'Add README and project structure', author: 'Developer', date: '2024-01-11', branch: 'main' },
  { hash: 'i7j8k9l', message: 'Setup TypeScript and Vite config', author: 'Developer', date: '2024-01-12', branch: 'main' },
  { hash: 'm0n1o2p', message: 'Add basic React components', author: 'Developer', date: '2024-01-13', branch: 'main' },
  { hash: 'q3r4s5t', message: 'Implement file explorer sidebar', author: 'Developer', date: '2024-01-14', branch: 'main' },
];

export const useAppStore = create<AppState>((set, get) => ({
  theme: 'vs-dark',
  activeView: 'explorer',
  sidebarVisible: true,
  sidebarWidth: 240,
  panelVisible: true,
  panelHeight: 200,
  activePanelTab: 'terminal',
  tabs: [],
  activeTabId: null,
  editorGroups: [{ id: 'group-1', activeTabId: null }],
  activeGroupId: 'group-1',
  files: demoFiles,
  fileContents: { ...fileContents },
  installedExtensions: ['prettier', 'eslint', 'gitlens', 'live-server', 'rest-client'],
  gitCommits: initialGitCommits,
  currentBranch: 'main',
  branches: ['main', 'develop', 'feature/auth'],
  problems: initialProblems,
  settings: {},
  commandPaletteOpen: false,
  quickOpenOpen: false,
  toast: null,
  terminalTabs: [{ id: 'term-1', name: 'bash', history: [{ type: 'output', content: 'Welcome to VS Code: Web Terminal v1.0.0' }, { type: 'output', content: 'Type "help" for available commands.' }, { type: 'output', content: '' }], cwd: '/workspace', commandHistory: [], commandHistoryIndex: -1 }],
  activeTerminalId: 'term-1',

  openTab: (path: string) => {
    const state = get();
    const existing = state.tabs.find((t) => t.path === path);
    if (existing) {
      set({ activeTabId: existing.id });
      return;
    }
    const name = path.split('/').pop() || path;
    const language = getLanguageFromPath(path);
    const content = state.fileContents[path] || '';
    const newTab: EditorTab = {
      id: uuidv4(),
      path,
      name,
      isActive: true,
      isDirty: false,
      language,
      content,
    };
    const updatedTabs = state.tabs.map((t) => ({ ...t, isActive: false })).concat(newTab);
    set({ tabs: updatedTabs, activeTabId: newTab.id });
    persistence.saveTabs(updatedTabs);
  },

  openNewTab: (name?: string) => {
    const state = get();
    const tabName = name || getUntitledName();
    const newTab: EditorTab = {
      id: uuidv4(),
      path: `/untitled/${tabName}`,
      name: tabName,
      isActive: true,
      isDirty: false,
      language: 'plaintext',
      content: '',
    };
    const updatedTabs = state.tabs.map((t) => ({ ...t, isActive: false })).concat(newTab);
    set({ tabs: updatedTabs, activeTabId: newTab.id });
    persistence.saveTabs(updatedTabs);
  },

  closeTab: (tabId: string) => {
    const state = get();
    const idx = state.tabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;
    const updatedTabs = state.tabs.filter((t) => t.id !== tabId);
    let newActiveId = state.activeTabId;
    if (state.activeTabId === tabId) {
      const newIdx = Math.min(idx, updatedTabs.length - 1);
      newActiveId = updatedTabs[newIdx]?.id || null;
      if (newActiveId) {
        const targetIdx = updatedTabs.findIndex((t) => t.id === newActiveId);
        if (targetIdx !== -1) updatedTabs[targetIdx] = { ...updatedTabs[targetIdx], isActive: true };
      }
    }
    set({ tabs: updatedTabs, activeTabId: newActiveId });
    persistence.saveTabs(updatedTabs);
  },

  setActiveTab: (tabId: string) => {
    const state = get();
    const updatedTabs = state.tabs.map((t) => ({ ...t, isActive: t.id === tabId }));
    set({ tabs: updatedTabs, activeTabId: tabId });
  },

  updateTabContent: (tabId: string, content: string) => {
    const state = get();
    const updatedTabs = state.tabs.map((t) =>
      t.id === tabId ? { ...t, content, isDirty: true } : t
    );
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      set({ tabs: updatedTabs, fileContents: { ...state.fileContents, [tab.path]: content } });
    } else {
      set({ tabs: updatedTabs });
    }
  },

  saveTab: (tabId?: string) => {
    const state = get();
    const targetId = tabId || state.activeTabId;
    if (!targetId) return;
    const updatedTabs = state.tabs.map((t) =>
      t.id === targetId ? { ...t, isDirty: false } : t
    );
    const tab = state.tabs.find((t) => t.id === targetId);
    if (tab) {
      persistence.saveFile(tab.path, tab.content);
    }
    set({ tabs: updatedTabs });
    persistence.saveTabs(updatedTabs);
  },

  saveAllTabs: () => {
    const state = get();
    const updatedTabs = state.tabs.map((t) => ({ ...t, isDirty: false }));
    set({ tabs: updatedTabs });
    persistence.saveTabs(updatedTabs);
  },

  setTheme: (theme: ThemeName) => {
    set({ theme });
    persistence.saveSetting('theme', theme);
  },

  setActiveView: (view: ActivityView) => {
    set({ activeView: view, sidebarVisible: true });
    persistence.saveWorkspaceState({ activeView: view, sidebarVisible: true });
  },

  toggleSidebar: () => {
    const state = get();
    const next = !state.sidebarVisible;
    set({ sidebarVisible: next });
    persistence.saveWorkspaceState({ sidebarVisible: next });
  },

  togglePanel: () => {
    const state = get();
    const next = !state.panelVisible;
    set({ panelVisible: next });
    persistence.saveWorkspaceState({ panelVisible: next });
  },

  setActivePanelTab: (tab: PanelTab) => {
    set({ activePanelTab: tab, panelVisible: true });
    persistence.saveWorkspaceState({ activePanelTab: tab, panelVisible: true });
  },

  setPanelHeight: (height: number) => {
    set({ panelHeight: Math.max(100, Math.min(height, 500)) });
  },

  setSidebarWidth: (width: number) => {
    set({ sidebarWidth: Math.max(170, Math.min(width, 600)) });
  },

  createFile: (_path: string, name: string) => {
    const state = get();
    const newPath = `${_path}/${name}`;
    const newFile: FileNode = {
      id: uuidv4(),
      name,
      path: newPath,
      type: 'file',
      language: getLanguageFromPath(newPath),
    };
    const updatedFiles = [...state.files];
    const addToFolder = (nodes: FileNode[]): boolean => {
      for (const node of nodes) {
        if (node.type === 'directory' && node.path === _path && node.children) {
          node.children.push(newFile);
          return true;
        }
        if (node.children && addToFolder(node.children)) return true;
      }
      return false;
    };
    addToFolder(updatedFiles);
    set({
      files: updatedFiles,
      fileContents: { ...state.fileContents, [newPath]: '' },
    });
    get().openTab(newPath);
  },

  deleteFile: (path: string) => {
    const state = get();
    const removeFromTree = (nodes: FileNode[]): FileNode[] => {
      return nodes.filter((n) => {
        if (n.path === path) return false;
        if (n.children) n.children = removeFromTree(n.children);
        return true;
      });
    };
    const updatedContents = { ...state.fileContents };
    delete updatedContents[path];
    const updatedTabs = state.tabs.filter((t) => t.path !== path);
    set({
      files: removeFromTree(state.files),
      fileContents: updatedContents,
      tabs: updatedTabs,
      activeTabId: updatedTabs.length > 0 ? updatedTabs[0].id : null,
    });
    persistence.deleteFile(path);
  },

  renameFile: (oldPath: string, newName: string) => {
    const state = get();
    const parentPath = oldPath.substring(0, oldPath.lastIndexOf('/'));
    const newPath = `${parentPath}/${newName}`;
    const renameInTree = (nodes: FileNode[]): FileNode[] => {
      return nodes.map((n) => {
        if (n.path === oldPath) {
          return { ...n, name: newName, path: newPath };
        }
        if (n.children) {
          return { ...n, children: renameInTree(n.children) };
        }
        return n;
      });
    };
    const updatedContents = { ...state.fileContents };
    if (updatedContents[oldPath] !== undefined) {
      updatedContents[newPath] = updatedContents[oldPath];
      delete updatedContents[oldPath];
    }
    const updatedTabs = state.tabs.map((t) =>
      t.path === oldPath ? { ...t, path: newPath, name: newName } : t
    );
    set({ files: renameInTree(state.files), fileContents: updatedContents, tabs: updatedTabs });
  },

  toggleFolder: (path: string) => {
    const state = get();
    const toggleInTree = (nodes: FileNode[]): FileNode[] => {
      return nodes.map((n) => {
        if (n.path === path && n.type === 'directory') {
          return { ...n, isExpanded: !n.isExpanded };
        }
        if (n.children) {
          return { ...n, children: toggleInTree(n.children) };
        }
        return n;
      });
    };
    set({ files: toggleInTree(state.files) });
  },

  installExtension: (id: string) => {
    const state = get();
    if (!state.installedExtensions.includes(id)) {
      const next = [...state.installedExtensions, id];
      set({ installedExtensions: next });
      persistence.saveExtensions(next);
    }
  },

  uninstallExtension: (id: string) => {
    const state = get();
    const next = state.installedExtensions.filter((e) => e !== id);
    set({ installedExtensions: next });
    persistence.saveExtensions(next);
  },

  setProblems: (problems: Problem[]) => set({ problems }),

  setCurrentBranch: (branch: string) => {
    set({ currentBranch: branch });
    persistence.saveGitState(get().gitCommits, get().branches, branch);
  },

  setCommandPaletteOpen: (open: boolean) => set({ commandPaletteOpen: open }),

  setQuickOpenOpen: (open: boolean) => set({ quickOpenOpen: open }),

  showToast: (message: string) => {
    set({ toast: { message, visible: true } });
    setTimeout(() => set({ toast: null }), 4000);
  },

  hideToast: () => set({ toast: null }),

  setSettings: (settings: Record<string, unknown>) => set({ settings }),

  splitEditor: () => {
    const state = get();
    const newGroup: EditorGroup = { id: `group-${state.editorGroups.length + 1}`, activeTabId: null };
    set({
      editorGroups: [...state.editorGroups, newGroup],
      activeGroupId: newGroup.id,
    });
  },

  closeAllTabs: () => {
    set({ tabs: [], activeTabId: null });
    persistence.saveTabs([]);
  },

  addGitCommit: (message: string) => {
    const state = get();
    const newCommit: GitCommit = {
      hash: Math.random().toString(36).substring(2, 9),
      message,
      author: 'Developer',
      date: new Date().toISOString().split('T')[0],
      branch: state.currentBranch,
    };
    const next = [newCommit, ...state.gitCommits];
    set({ gitCommits: next });
    persistence.saveGitState(next, state.branches, state.currentBranch);
  },

  persistState: () => {
    const state = get();
    persistence.saveWorkspaceState({
      activeView: state.activeView,
      sidebarVisible: state.sidebarVisible,
      sidebarWidth: state.sidebarWidth,
      panelVisible: state.panelVisible,
      panelHeight: state.panelHeight,
      activePanelTab: state.activePanelTab,
      activeTabId: state.activeTabId,
      theme: state.theme,
    });
  },

  createTerminalTab: () => {
    const state = get();
    const count = state.terminalTabs.length + 1;
    const newTab: TerminalTab = {
      id: `term-${Date.now()}`,
      name: count === 1 ? 'bash' : `bash-${count}`,
      history: [
        { type: 'output', content: 'Welcome to VS Code: Web Terminal v1.0.0' },
        { type: 'output', content: 'Type "help" for available commands.' },
        { type: 'output', content: '' },
      ],
      cwd: '/workspace',
      commandHistory: [],
      commandHistoryIndex: -1,
    };
    set({ terminalTabs: [...state.terminalTabs, newTab], activeTerminalId: newTab.id });
  },

  closeTerminalTab: (id: string) => {
    const state = get();
    if (state.terminalTabs.length <= 1) {
      // Don't close the last tab, just clear it
      const cleared = state.terminalTabs.map((t) =>
        t.id === id
          ? { ...t, history: [{ type: 'output', content: '' }], cwd: '/workspace', commandHistory: [], commandHistoryIndex: -1 }
          : t
      );
      set({ terminalTabs: cleared });
      return;
    }
    const filtered = state.terminalTabs.filter((t) => t.id !== id);
    const newActive = state.activeTerminalId === id ? filtered[filtered.length - 1].id : state.activeTerminalId;
    set({ terminalTabs: filtered, activeTerminalId: newActive });
  },

  setActiveTerminal: (id: string) => {
    set({ activeTerminalId: id });
  },

  updateTerminalHistory: (id: string, history: { type: string; content: string }[]) => {
    const state = get();
    set({
      terminalTabs: state.terminalTabs.map((t) => t.id === id ? { ...t, history } : t),
    });
  },

  updateTerminalCwd: (id: string, cwd: string) => {
    const state = get();
    set({
      terminalTabs: state.terminalTabs.map((t) => t.id === id ? { ...t, cwd } : t),
    });
  },

  appendTerminalCommand: (id: string, cmd: string) => {
    const state = get();
    set({
      terminalTabs: state.terminalTabs.map((t) =>
        t.id === id
          ? { ...t, commandHistory: [...t.commandHistory, cmd], commandHistoryIndex: -1 }
          : t
      ),
    });
  },
}));

export default useAppStore;
