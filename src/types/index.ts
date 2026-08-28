export interface FileNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  isExpanded?: boolean;
  language?: string;
  isGitIgnored?: boolean;
  gitStatus?: 'added' | 'modified' | 'deleted' | 'untracked' | 'staged';
}

export interface EditorTab {
  id: string;
  path: string;
  name: string;
  isActive: boolean;
  isDirty: boolean;
  language: string;
  content: string;
  viewState?: any;
}

export interface Extension {
  id: string;
  name: string;
  publisher: string;
  version: string;
  description: string;
  icon: string;
  installed: boolean;
  enabled: boolean;
  rating: number;
  downloadCount: string;
  category: string;
  isReal?: boolean;
}

export interface GitCommit {
  hash: string;
  message: string;
  author: string;
  date: string;
  branch: string;
}

export interface TerminalSession {
  id: string;
  name: string;
  isActive: boolean;
  history: TerminalLine[];
  cwd: string;
  mode: 'bash' | 'claude';
}

export interface TerminalLine {
  type: 'prompt' | 'input' | 'output' | 'error' | 'claude-tool';
  content: string;
  timestamp: number;
}

export interface TerminalTab {
  id: string;
  name: string;
  history: { type: string; content: string }[];
  cwd: string;
  commandHistory: string[];
  commandHistoryIndex: number;
}

export interface Problem {
  id: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file: string;
  line: number;
  column: number;
  source: string;
  code?: string;
}

export type PanelTab = 'terminal' | 'output' | 'problems' | 'debug' | 'preview';
export type ActivityView = 'explorer' | 'search' | 'scm' | 'run' | 'extensions' | 'ai-agent';
export type ThemeName = 'vs-dark' | 'vs' | 'solarized-dark' | 'monokai' | 'github';
export type AIModel = 'claude-opus-4-7' | 'claude-sonnet-4' | 'gpt-4o';

export interface ClaudeMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  tools?: ClaudeTool[];
  isStreaming?: boolean;
}

export interface ClaudeTool {
  id: string;
  name: string;
  args: Record<string, any>;
  status: 'running' | 'completed' | 'error';
  output?: string;
  expanded: boolean;
}
