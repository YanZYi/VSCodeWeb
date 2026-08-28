import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { EditorTab, GitCommit, ThemeName, ActivityView, PanelTab } from '@/types';

interface VSCodeDB extends DBSchema {
  files: {
    key: string;
    value: { path: string; content: string; lastModified: number; language: string };
  };
  tabs: {
    key: string;
    value: { id: string; path: string; isActive: boolean; isDirty: boolean; viewState?: any };
  };
  settings: {
    key: string;
    value: { key: string; value: unknown };
  };
  extensions: {
    key: string;
    value: { id: string; installed: boolean; enabled: boolean };
  };
  git: {
    key: string;
    value: { key: string; value: unknown };
  };
  terminal: {
    key: string;
    value: { key: string; value: unknown };
  };
  workspace: {
    key: string;
    value: { key: string; value: unknown };
  };
  claudeRepl: {
    key: number;
    value: { id: number; role: string; content: string; timestamp: number };
  };
}

const DB_NAME = 'vscode-web-clone';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<VSCodeDB>> | null = null;

function getDB(): Promise<IDBPDatabase<VSCodeDB>> {
  if (!dbPromise) {
    dbPromise = openDB<VSCodeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'path' });
        if (!db.objectStoreNames.contains('tabs')) db.createObjectStore('tabs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('extensions')) db.createObjectStore('extensions', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('git')) db.createObjectStore('git', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('terminal')) db.createObjectStore('terminal', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('workspace')) db.createObjectStore('workspace', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('claudeRepl')) db.createObjectStore('claudeRepl', { keyPath: 'id', autoIncrement: true });
      },
    });
  }
  return dbPromise;
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

function debouncedSave(callback: () => void) {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(callback, 300);
}

export const persistence = {
  async saveFiles(files: Record<string, string>) {
    debouncedSave(async () => {
      const db = await getDB();
      const tx = db.transaction('files', 'readwrite');
      const now = Date.now();
      for (const [path, content] of Object.entries(files)) {
        await tx.store.put({ path, content, lastModified: now, language: path.split('.').pop() || 'plaintext' });
      }
      await tx.done;
    });
  },

  async loadFiles(): Promise<Record<string, string>> {
    const db = await getDB();
    const all = await db.getAll('files');
    const result: Record<string, string> = {};
    for (const item of all) {
      result[item.path] = item.content;
    }
    return result;
  },

  async saveFile(path: string, content: string) {
    const db = await getDB();
    await db.put('files', { path, content, lastModified: Date.now(), language: path.split('.').pop() || 'plaintext' });
  },

  async saveTabs(tabs: EditorTab[]) {
    debouncedSave(async () => {
      const db = await getDB();
      const tx = db.transaction('tabs', 'readwrite');
      await tx.store.clear();
      for (const tab of tabs) {
        await tx.store.put({
          id: tab.id,
          path: tab.path,
          isActive: tab.isActive,
          isDirty: tab.isDirty,
          viewState: tab.viewState,
        });
      }
      await tx.done;
    });
  },

  async loadTabs(): Promise<EditorTab[]> {
    const db = await getDB();
    const all = await db.getAll('tabs');
    return all.map((t) => ({
      id: t.id,
      path: t.path,
      name: t.path.split('/').pop() || t.path,
      isActive: t.isActive,
      isDirty: t.isDirty,
      language: t.path.split('.').pop() || 'plaintext',
      content: '',
      viewState: t.viewState,
    }));
  },

  async saveSetting(key: string, value: unknown) {
    const db = await getDB();
    await db.put('settings', { key, value });
  },

  async loadSettings(): Promise<Record<string, unknown>> {
    const db = await getDB();
    const all = await db.getAll('settings');
    const result: Record<string, unknown> = {};
    for (const item of all) {
      result[item.key] = item.value;
    }
    return result;
  },

  async saveWorkspaceState(state: {
    activeView?: ActivityView;
    sidebarVisible?: boolean;
    sidebarWidth?: number;
    panelVisible?: boolean;
    panelHeight?: number;
    activePanelTab?: PanelTab;
    activeTabId?: string | null;
    theme?: ThemeName;
  }) {
    debouncedSave(async () => {
      const db = await getDB();
      const tx = db.transaction('workspace', 'readwrite');
      for (const [key, value] of Object.entries(state)) {
        await tx.store.put({ key, value });
      }
      await tx.done;
    });
  },

  async loadWorkspaceState(): Promise<Record<string, unknown>> {
    const db = await getDB();
    const all = await db.getAll('workspace');
    const result: Record<string, unknown> = {};
    for (const item of all) {
      result[item.key] = item.value;
    }
    return result;
  },

  async saveGitState(commits: GitCommit[], branches: string[], currentBranch: string) {
    const db = await getDB();
    const tx = db.transaction('git', 'readwrite');
    await tx.store.put({ key: 'commits', value: commits });
    await tx.store.put({ key: 'branches', value: branches });
    await tx.store.put({ key: 'currentBranch', value: currentBranch });
    await tx.done;
  },

  async loadGitState(): Promise<{ commits: GitCommit[]; branches: string[]; currentBranch: string } | null> {
    const db = await getDB();
    const commits = await db.get('git', 'commits');
    const branches = await db.get('git', 'branches');
    const currentBranch = await db.get('git', 'currentBranch');
    if (!commits || !branches || !currentBranch) return null;
    return {
      commits: commits.value as GitCommit[],
      branches: branches.value as string[],
      currentBranch: currentBranch.value as string,
    };
  },

  async saveExtensions(installedIds: string[]) {
    const db = await getDB();
    const tx = db.transaction('extensions', 'readwrite');
    await tx.store.clear();
    for (const id of installedIds) {
      await tx.store.put({ id, installed: true, enabled: true });
    }
    await tx.done;
  },

  async loadExtensions(): Promise<string[]> {
    const db = await getDB();
    const all = await db.getAll('extensions');
    return all.filter((e) => e.installed).map((e) => e.id);
  },

  async saveTerminalState(cwd: string, history: string[]) {
    const db = await getDB();
    const tx = db.transaction('terminal', 'readwrite');
    await tx.store.put({ key: 'cwd', value: cwd });
    await tx.store.put({ key: 'history', value: history });
    await tx.done;
  },

  async loadTerminalState(): Promise<{ cwd: string; history: string[] } | null> {
    const db = await getDB();
    const cwd = await db.get('terminal', 'cwd');
    const history = await db.get('terminal', 'history');
    if (!cwd || !history) return null;
    return { cwd: cwd.value as string, history: history.value as string[] };
  },

  async deleteFile(path: string) {
    const db = await getDB();
    await db.delete('files', path);
  },

  async clearAll() {
    const db = await getDB();
    const stores = ['files', 'tabs', 'settings', 'extensions', 'git', 'terminal', 'workspace', 'claudeRepl'] as const;
    for (const store of stores) {
      const tx = db.transaction(store, 'readwrite');
      await tx.store.clear();
      await tx.done;
    }
  },
};

export default persistence;
