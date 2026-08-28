import { useState, useMemo, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { persistence } from '@/lib/persistence';

// Inject spin animation
const SPIN_STYLE = document.createElement('style');
SPIN_STYLE.textContent = `
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes spin-reverse { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
`;
document.head.appendChild(SPIN_STYLE);

interface ExtensionData {
  id: string;
  name: string;
  publisher: string;
  version: string;
  description: string;
  iconColor: string;
  iconLetter: string;
  installed: boolean;
  rating: number;
  downloadCount: string;
  category: string;
  isReal?: boolean;
  details?: string;
  features?: string[];
  changelog?: { version: string; date: string; changes: string[] }[];
}

const ALL_EXTENSIONS: ExtensionData[] = [
  {
    id: 'esbenp.prettier-vscode',
    name: 'Prettier - Code: formatter',
    publisher: 'Prettier',
    version: '3.3.3',
    description: 'Code: formatter using prettier',
    iconColor: '#3178C6',
    iconLetter: '{}',
    installed: true,
    rating: 4.8,
    downloadCount: '35.2M',
    category: 'Formatters',
    isReal: true,
    details: 'Prettier is an opinionated code formatter. It enforces a consistent style by parsing your code and re-printing it with its own rules that take the maximum line length into account, wrapping code when necessary.',
    features: ['Format on save', 'Format selection', 'Support for 20+ languages', 'Customizable configuration'],
    changelog: [{ version: '3.3.3', date: '2024-06-15', changes: ['Fixed formatting bug', 'Improved TypeScript support'] }],
  },
  {
    id: 'dbaeumer.vscode-eslint',
    name: 'ESLint',
    publisher: 'Dirk Baeumer',
    version: '3.0.10',
    description: 'Integrates ESLint JavaScript',
    iconColor: '#7A3E9D',
    iconLetter: '{;}',
    installed: true,
    rating: 4.7,
    downloadCount: '28.7M',
    category: 'Linters',
    isReal: true,
    details: 'Integrates ESLint into VS Code. If you are new to ESLint check the documentation. The extension uses the ESLint library installed in the opened workspace folder.',
    features: ['Real-time linting', 'Auto-fix on save', 'Custom rule configuration', 'Support for JSX/TSX'],
    changelog: [{ version: '3.0.10', date: '2024-05-20', changes: ['Updated ESLint engine', 'Performance improvements'] }],
  },
  {
    id: 'eamodio.gitlens',
    name: 'GitLens — Git supercharged',
    publisher: 'GitKraken',
    version: '15.2.0',
    description: 'Supercharge Git within VS Code',
    iconColor: '#3178C6',
    iconLetter: 'G',
    installed: false,
    rating: 4.8,
    downloadCount: '18.4M',
    category: 'SCM Providers',
    isReal: true,
    details: 'GitLens supercharges Git inside VS Code. It helps you to visualize code authorship at a glance via Git blame annotations and CodeLens, seamlessly navigate and explore Git repositories, gain valuable insights via rich visualizations and powerful comparison commands, and so much more.',
    features: ['Line blame annotations', 'CodeLens integration', 'Branch comparison', 'Commit search'],
    changelog: [{ version: '15.2.0', date: '2024-06-01', changes: ['New AI features', 'Improved performance'] }],
  },
  {
    id: 'ritwickdey.LiveServer',
    name: 'Live Server',
    publisher: 'Ritwick Dey',
    version: '5.7.9',
    description: 'Launch a development local server',
    iconColor: '#4CAF50',
    iconLetter: 'L',
    installed: false,
    rating: 4.5,
    downloadCount: '42.1M',
    category: 'Other',
    isReal: true,
    details: 'Launch a development local server with a live reload feature for static and dynamic pages.',
    features: ['Live browser reload', 'Customizable port', 'HTTPS support', 'Proxy support'],
    changelog: [{ version: '5.7.9', date: '2023-12-10', changes: ['Bug fixes', 'Security update'] }],
  },
  {
    id: 'humao.rest-client',
    name: 'REST Client',
    publisher: 'Huachao Mao',
    version: '0.25.1',
    description: 'REST Client for Visual Studio Code',
    iconColor: '#4CAF50',
    iconLetter: 'R',
    installed: false,
    rating: 4.6,
    downloadCount: '2.1M',
    category: 'Debuggers',
    isReal: true,
    details: 'REST Client allows you to send HTTP request and view the response directly in Visual Studio Code.',
    features: ['Send HTTP requests', 'Syntax highlighting', 'Variables support', 'Generate code snippets'],
    changelog: [{ version: '0.25.1', date: '2024-01-20', changes: ['Added multipart support', 'Improved response view'] }],
  },
  {
    id: 'ms-python.python',
    name: 'Python',
    publisher: 'Microsoft',
    version: '2024.12.0',
    description: 'IntelliSense, linting, debugging for Python',
    iconColor: '#3776AB',
    iconLetter: 'Py',
    installed: false,
    rating: 4.6,
    downloadCount: '15.8M',
    category: 'Programming Languages',
    details: 'A Visual Studio Code extension with rich support for the Python language (for all actively supported versions of the language: >=3.7), including features such as IntelliSense, linting, debugging, code navigation, code formatting, refactoring, variable explorer, test explorer, and more!',
    features: ['IntelliSense', 'Linting', 'Debugging', 'Code formatting', 'Unit testing'],
    changelog: [{ version: '2024.12.0', date: '2024-06-10', changes: ['New Pylance features', 'Improved Django support'] }],
  },
  {
    id: 'ms-azuretools.vscode-docker',
    name: 'Docker',
    publisher: 'Microsoft',
    version: '1.29.2',
    description: 'Makes it easy to create, manage debug containerized apps',
    iconColor: '#0DB7ED',
    iconLetter: 'D',
    installed: false,
    rating: 4.7,
    downloadCount: '25.1M',
    category: 'Debuggers',
    details: 'The Docker extension makes it easy to build, manage, and deploy containerized applications from Visual Studio Code. It also provides one-click debugging of Node.js, Python, and .NET inside a container.',
    features: ['Dockerfile support', 'Compose file support', 'Container management', 'Image registry integration'],
    changelog: [{ version: '1.29.2', date: '2024-05-15', changes: ['Bug fixes', 'New compose features'] }],
  },
  {
    id: 'golang.go',
    name: 'Go',
    publisher: 'Go Team at Google',
    version: '0.41.0',
    description: 'Rich Go language support',
    iconColor: '#00ADD8',
    iconLetter: 'Go',
    installed: false,
    rating: 4.5,
    downloadCount: '8.2M',
    category: 'Programming Languages',
    details: 'This extension provides rich language support for the Go programming language in VS Code.',
    features: ['IntelliSense', 'Code navigation', 'Testing support', 'Debugging'],
    changelog: [{ version: '0.41.0', date: '2024-04-01', changes: ['Updated language server', 'Improved module support'] }],
  },
  {
    id: 'rust-lang.rust-analyzer',
    name: 'Rust Analyzer',
    publisher: 'rust-analyzer',
    version: '0.3.2000',
    description: 'Rust language support',
    iconColor: '#DEA584',
    iconLetter: 'Rs',
    installed: false,
    rating: 4.7,
    downloadCount: '4.5M',
    category: 'Programming Languages',
    details: 'Rust Analyzer is a language server for the Rust programming language. It provides features like completion and goto definition for many code editors.',
    features: ['Auto-completion', 'Go to definition', 'Refactoring', 'Diagnostics'],
    changelog: [{ version: '0.3.2000', date: '2024-06-01', changes: ['Performance improvements', 'New assists'] }],
  },
  {
    id: 'vscodevim.vim',
    name: 'Vim',
    publisher: 'vscodevim',
    version: '1.27.3',
    description: 'Vim emulation for Visual Studio Code',
    iconColor: '#019733',
    iconLetter: 'V',
    installed: false,
    rating: 4.2,
    downloadCount: '3.9M',
    category: 'Keymaps',
    details: 'Vim emulation for Visual Studio Code. Vim is a highly configurable text editor built to enable efficient text editing.',
    features: ['Normal/Insert/Visual modes', 'Macros', 'Vim commands', 'Custom keybindings'],
    changelog: [{ version: '1.27.3', date: '2024-03-15', changes: ['Fixed visual mode bug', 'Improved neovim integration'] }],
  },
  {
    id: 'coenraads.bracket-pair-colorizer',
    name: 'Bracket Pair Colorizer',
    publisher: 'Coenraads',
    version: '1.0.62',
    description: 'A customizable extension for colorizing matching brackets',
    iconColor: '#FF6B6B',
    iconLetter: '()',
    installed: false,
    rating: 4.7,
    downloadCount: '6.2M',
    category: 'Extension Packs',
    details: 'This extension allows matching brackets to be identified with colours. The user can define which characters to match, and which colours to use.',
    features: ['Customizable colors', 'Scope line rendering', 'Support for multiple bracket types'],
    changelog: [{ version: '1.0.62', date: '2023-10-01', changes: ['Deprecated in favor of built-in feature'] }],
  },
  {
    id: 'formulahendry.auto-rename-tag',
    name: 'Auto Rename Tag',
    publisher: 'Jun Han',
    version: '0.1.10',
    description: 'Auto rename paired HTML/XML tag',
    iconColor: '#E34C26',
    iconLetter: '<>',
    installed: false,
    rating: 4.5,
    downloadCount: '12.8M',
    category: 'Other',
    details: 'Automatically rename paired HTML/XML tag, same as Visual Studio IDE does.',
    features: ['Auto rename paired tags', 'Support for HTML, XML, JSX', 'Customizable tag list'],
    changelog: [{ version: '0.1.10', date: '2023-08-20', changes: ['Bug fixes', 'Performance improvements'] }],
  },
  {
    id: 'christian-kohler.path-intellisense',
    name: 'Path Intellisense',
    publisher: 'Christian Kohler',
    version: '2.9.0',
    description: 'Visual Studio Code plugin that autocompletes filenames',
    iconColor: '#F7DF1E',
    iconLetter: '/',
    installed: false,
    rating: 4.6,
    downloadCount: '14.6M',
    category: 'Other',
    details: 'Visual Studio Code plugin that autocompletes filenames.',
    features: ['Path autocomplete', 'Hidden files support', 'Custom mapping'],
    changelog: [{ version: '2.9.0', date: '2024-02-01', changes: ['Added support for monorepos', 'Bug fixes'] }],
  },
  {
    id: 'pkief.material-icon-theme',
    name: 'Material Icon Theme',
    publisher: 'Philipp Kief',
    version: '5.9.0',
    description: 'Material Design Icons for Visual Studio Code',
    iconColor: '#2196F3',
    iconLetter: 'M',
    installed: false,
    rating: 4.9,
    downloadCount: '31.4M',
    category: 'Themes',
    details: 'Get the Material Design icons into your VS Code.',
    features: ['2000+ file icons', 'Folder icons', 'Custom icon associations'],
    changelog: [{ version: '5.9.0', date: '2024-05-01', changes: ['New folder icons', 'Added support for new file types'] }],
  },
  {
    id: 'binaryfy.one-dark-pro',
    name: 'One Dark Pro',
    publisher: 'BinaryFy',
    version: '3.17.0',
    description: 'Atom One Dark theme for VS Code',
    iconColor: '#5C6370',
    iconLetter: '1',
    installed: false,
    rating: 4.7,
    downloadCount: '6.5M',
    category: 'Themes',
    details: 'Atom One Dark theme for Visual Studio Code.',
    features: ['Beautiful dark theme', 'Customizable accent colors', 'Italic variant'],
    changelog: [{ version: '3.17.0', date: '2024-04-10', changes: ['Updated color scheme', 'Improved contrast'] }],
  },
  {
    id: 'gruntfuggly.todo-tree',
    name: 'Todo Tree',
    publisher: 'Gruntfuggly',
    version: '0.0.226',
    description: 'Show TODO, FIXME, etc. comment tags in a tree view',
    iconColor: '#4CAF50',
    iconLetter: 'T',
    installed: false,
    rating: 4.7,
    downloadCount: '4.7M',
    category: 'Other',
    details: 'This extension quickly searches (using ripgrep) your workspace for comment tags like TODO and FIXME, and displays them in a tree view in the explorer pane.',
    features: ['TODO/FIXME highlighting', 'Customizable tags', 'Tree view', 'Regex support'],
    changelog: [{ version: '0.0.226', date: '2024-01-15', changes: ['Performance improvements', 'Bug fixes'] }],
  },
  {
    id: 'oderwat.indent-rainbow',
    name: 'indent-rainbow',
    publisher: 'oderwat',
    version: '8.3.1',
    description: 'Makes indentation easier to read',
    iconColor: '#FF9800',
    iconLetter: 'I',
    installed: false,
    rating: 4.6,
    downloadCount: '7.3M',
    category: 'Other',
    details: 'This extension colorizes the indentation in front of your text, alternating four different colors on each step.',
    features: ['Rainbow indentation', 'Customizable colors', 'Error highlighting'],
    changelog: [{ version: '8.3.1', date: '2024-03-01', changes: ['Added theme support', 'Bug fixes'] }],
  },
  {
    id: 'streetsidesoftware.code-spell-checker',
    name: 'Code Spell Checker',
    publisher: 'Street Side Software',
    version: '3.0.1',
    description: 'Spelling checker for source code',
    iconColor: '#4CAF50',
    iconLetter: 'Sp',
    installed: false,
    rating: 4.4,
    downloadCount: '8.2M',
    category: 'Other',
    details: 'A basic spell checker that works well with code and documents. The goal of this spell checker is to help catch common spelling errors while keeping the number of false positives low.',
    features: ['Spell checking', 'Custom dictionaries', 'Multi-language support'],
    changelog: [{ version: '3.0.1', date: '2024-05-20', changes: ['Updated dictionaries', 'Performance improvements'] }],
  },
  {
    id: 'rangav.vscode-thunder-client',
    name: 'Thunder Client',
    publisher: 'Thunder Client',
    version: '2.24.0',
    description: 'Lightweight REST API Client for VS Code',
    iconColor: '#4CAF50',
    iconLetter: 'Tc',
    installed: false,
    rating: 4.6,
    downloadCount: '3.5M',
    category: 'Testing',
    details: 'Thunder Client is a lightweight Rest API Client Extension for Visual Studio Code with simple and clean design.',
    features: ['Lightweight', 'No separate app needed', 'Scriptless testing', 'Environment variables'],
    changelog: [{ version: '2.24.0', date: '2024-06-05', changes: ['New UI', 'Improved collection sync'] }],
  },
  {
    id: 'wix.vscode-import-cost',
    name: 'Import Cost',
    publisher: 'Wix',
    version: '3.3.0',
    description: 'Display import/require package size in the editor',
    iconColor: '#FF6F00',
    iconLetter: '$',
    installed: false,
    rating: 4.3,
    downloadCount: '3.8M',
    category: 'Other',
    details: 'This extension will display inline in the editor the size of the imported package.',
    features: ['Inline size display', 'Support for JS/TS', 'Webpack-compatible'],
    changelog: [{ version: '3.3.0', date: '2024-02-15', changes: ['Updated size calculation', 'Bug fixes'] }],
  },
  {
    id: 'usernamehw.errorlens',
    name: 'Error Lens',
    publisher: 'Alexander',
    version: '3.20.0',
    description: 'Improve highlighting of errors, warnings...',
    iconColor: '#F44336',
    iconLetter: 'E',
    installed: false,
    rating: 4.8,
    downloadCount: '2.3M',
    category: 'Other',
    details: 'ErrorLens turbo-charges language diagnostic features by making diagnostics stand out more prominently.',
    features: ['Inline error messages', 'Customizable colors', 'Supports all languages'],
    changelog: [{ version: '3.20.0', date: '2024-06-01', changes: ['New message format options', 'Performance improvements'] }],
  },
  {
    id: 'alefragnani.bookmarks',
    name: 'Bookmarks',
    publisher: 'Alessandro Fragnani',
    version: '13.5.0',
    description: 'Navigate through bookmarks in your code',
    iconColor: '#2196F3',
    iconLetter: 'B',
    installed: false,
    rating: 4.6,
    downloadCount: '3.9M',
    category: 'Other',
    details: 'It helps you to navigate in your code, moving between important positions easily and quickly.',
    features: ['Toggle bookmarks', 'List all bookmarks', 'Jump to bookmark'],
    changelog: [{ version: '13.5.0', date: '2024-04-20', changes: ['New sidebar view', 'Bug fixes'] }],
  },
  {
    id: 'alefragnani.project-manager',
    name: 'Project Manager',
    publisher: 'Alessandro Fragnani',
    version: '12.8.0',
    description: 'Easily switch between projects',
    iconColor: '#FF9800',
    iconLetter: 'P',
    installed: false,
    rating: 4.6,
    downloadCount: '4.1M',
    category: 'Other',
    details: 'Easily switch between projects in Visual Studio Code.',
    features: ['Save projects', 'Switch between projects', 'Tag support'],
    changelog: [{ version: '12.8.0', date: '2024-05-10', changes: ['New project picker', 'Performance improvements'] }],
  },
  {
    id: 'shan.code-settings-sync',
    name: 'Settings Sync (deprecated)',
    publisher: 'Shan',
    version: '3.4.3',
    description: 'Synchronize Settings, Snippets, Themes...',
    iconColor: '#9C27B0',
    iconLetter: 'S',
    installed: false,
    rating: 4.4,
    downloadCount: '2.6M',
    category: 'Other',
    details: 'Synchronize settings, snippets, themes, file icons, launch settings, keybindings, workspaces and extensions across multiple machines using Gist.',
    features: ['Settings sync', 'GitHub Gist integration', 'One-click upload/download'],
    changelog: [{ version: '3.4.3', date: '2023-12-01', changes: ['Deprecated - use built-in Settings Sync'] }],
  },
  {
    id: 'yzhang.markdown-all-in-one',
    name: 'Markdown All in One',
    publisher: 'Yu Zhang',
    version: '3.6.2',
    description: 'All you need for Markdown',
    iconColor: '#2196F3',
    iconLetter: 'M',
    installed: false,
    rating: 4.6,
    downloadCount: '6.5M',
    category: 'Language Packs',
    details: 'All you need for Markdown (keyboard shortcuts, table of contents, auto preview and more).',
    features: ['Keyboard shortcuts', 'Table of contents', 'Auto preview', 'Math support'],
    changelog: [{ version: '3.6.2', date: '2024-03-15', changes: ['Improved TOC generation', 'Bug fixes'] }],
  },
  {
    id: 'redhat.vscode-yaml',
    name: 'YAML',
    publisher: 'Red Hat',
    version: '1.15.0',
    description: 'YAML Language Support',
    iconColor: '#CB171E',
    iconLetter: 'Y',
    installed: false,
    rating: 4.4,
    downloadCount: '18.2M',
    category: 'Programming Languages',
    details: 'Provides comprehensive YAML Language support to Visual Studio Code, via the yaml-language-server, with built-in Kubernetes syntax support.',
    features: ['Validation', 'Auto-completion', 'Hover support', 'Kubernetes support'],
    changelog: [{ version: '1.15.0', date: '2024-06-01', changes: ['Updated schema store', 'Bug fixes'] }],
  },
  {
    id: 'mtxr.sqltools',
    name: 'SQLTools',
    publisher: 'Matheus Teixeira',
    version: '0.28.0',
    description: 'Database management done right',
    iconColor: '#FF9800',
    iconLetter: 'Q',
    installed: false,
    rating: 4.3,
    downloadCount: '1.8M',
    category: 'Programming Languages',
    details: 'Database management tools for VS Code.',
    features: ['SQL auto-completion', 'Query execution', 'Connection manager', 'Multiple database support'],
    changelog: [{ version: '0.28.0', date: '2024-05-01', changes: ['New connection dialog', 'Bug fixes'] }],
  },
  {
    id: 'graphql.vscode-graphql',
    name: 'GraphQL',
    publisher: 'GraphQL Foundation',
    version: '0.12.0',
    description: 'GraphQL language support',
    iconColor: '#E10098',
    iconLetter: 'G',
    installed: false,
    rating: 4.2,
    downloadCount: '2.1M',
    category: 'Programming Languages',
    details: 'GraphQL extension for VS Code built by the GraphQL Foundation.',
    features: ['Syntax highlighting', 'Validation', 'Auto-completion', 'Go to definition'],
    changelog: [{ version: '0.12.0', date: '2024-04-15', changes: ['Updated language server', 'Bug fixes'] }],
  },
  {
    id: 'bradlc.vscode-tailwindcss',
    name: 'Tailwind CSS IntelliSense',
    publisher: 'Tailwind Labs',
    version: '0.12.0',
    description: 'Intelligent Tailwind CSS tooling',
    iconColor: '#38BDF8',
    iconLetter: 'T',
    installed: false,
    rating: 4.7,
    downloadCount: '8.5M',
    category: 'Other',
    details: 'Intelligent Tailwind CSS tooling for VS Code.',
    features: ['Auto-completion', 'Linting', 'Hover previews', 'Class sorting'],
    changelog: [{ version: '0.12.0', date: '2024-06-10', changes: ['Tailwind v4 alpha support', 'Bug fixes'] }],
  },
  {
    id: 'antfu.vite',
    name: 'Vite',
    publisher: 'Anthony Fu',
    version: '0.2.5',
    description: 'Vite-powered workflow',
    iconColor: '#646CFF',
    iconLetter: 'V',
    installed: false,
    rating: 4.5,
    downloadCount: '1.2M',
    category: 'Other',
    details: 'Vite integration for VS Code.',
    features: ['Vite project support', 'Build integration', 'Dev server control'],
    changelog: [{ version: '0.2.5', date: '2024-05-20', changes: ['Improved Vite detection', 'Bug fixes'] }],
  },
];

type CategoryFilter = 'All' | 'Installed' | 'Recommended' | 'Themes' | 'Debuggers';

export default function ExtensionsPanel() {
  const installedExtensions = useAppStore((s) => s.installedExtensions);
  const installExtension = useAppStore((s) => s.installExtension);
  const uninstallExtension = useAppStore((s) => s.uninstallExtension);
  const showToast = useAppStore((s) => s.showToast);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('All');
  const [selectedExtensionId, setSelectedExtensionId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'details' | 'features' | 'changelog'>('details');
  const [installingIds, setInstallingIds] = useState<Set<string>>(new Set());
  const [uninstallConfirmId, setUninstallConfirmId] = useState<string | null>(null);

  const extensions = useMemo(() => {
    return ALL_EXTENSIONS.map(ext => ({
      ...ext,
      installed: ext.installed || installedExtensions.includes(ext.id),
    }));
  }, [installedExtensions]);

  const filteredExtensions = useMemo(() => {
    let result = extensions;

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(ext =>
        ext.name.toLowerCase().includes(q) ||
        ext.description.toLowerCase().includes(q) ||
        ext.publisher.toLowerCase().includes(q) ||
        ext.category.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (activeFilter === 'Installed') {
      result = result.filter(ext => ext.installed);
    } else if (activeFilter === 'Recommended') {
      result = result.filter(ext => ext.isReal || ['Python', 'Docker', 'Tailwind CSS IntelliSense'].includes(ext.name));
    } else if (activeFilter === 'Themes') {
      result = result.filter(ext => ext.category === 'Themes');
    } else if (activeFilter === 'Debuggers') {
      result = result.filter(ext => ext.category === 'Debuggers' || ext.category === 'Testing');
    }

    return result;
  }, [extensions, searchQuery, activeFilter]);

  const handleInstall = useCallback((extId: string) => {
    setInstallingIds(prev => new Set(prev).add(extId));
    setTimeout(() => {
      installExtension(extId);
      setInstallingIds(prev => {
        const next = new Set(prev);
        next.delete(extId);
        return next;
      });
      const ext = extensions.find(e => e.id === extId);
      if (ext) showToast(`Installed ${ext.name}`);
      persistence.saveExtensions([...installedExtensions, extId]);
    }, 800);
  }, [installExtension, installedExtensions, extensions, showToast]);

  const handleUninstall = useCallback((extId: string) => {
    if (uninstallConfirmId === extId) {
      uninstallExtension(extId);
      setUninstallConfirmId(null);
      const ext = extensions.find(e => e.id === extId);
      if (ext) showToast(`Uninstalled ${ext.name}`);
      persistence.saveExtensions(installedExtensions.filter(id => id !== extId));
    } else {
      setUninstallConfirmId(extId);
    }
  }, [uninstallConfirmId, uninstallExtension, installedExtensions, extensions, showToast]);

  const handleCancelUninstall = useCallback(() => {
    setUninstallConfirmId(null);
  }, []);

  const selectedExtension = useMemo(() =>
    extensions.find(e => e.id === selectedExtensionId) || null
  , [extensions, selectedExtensionId]);

  // Detail view
  if (selectedExtension) {
    return (
      <ExtensionDetailView
        ext={selectedExtension}
        onBack={() => { setSelectedExtensionId(null); setDetailTab('details'); }}
        detailTab={detailTab}
        onTabChange={setDetailTab}
        isInstalling={installingIds.has(selectedExtension.id)}
        isUninstallConfirm={uninstallConfirmId === selectedExtension.id}
        onInstall={() => !selectedExtension.installed ? handleInstall(selectedExtension.id) : handleUninstall(selectedExtension.id)}
        onCancelUninstall={handleCancelUninstall}
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0" style={{ height: 35, padding: '0 12px 0 20px' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Extensions
        </span>
      </div>

      <div className="flex-1 overflow-auto" style={{ padding: '0 12px 8px' }}>
        {/* Search Input */}
        <div style={{ position: 'relative', marginBottom: 6 }}>
          <input
            placeholder="Search Extensions in Marketplace"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%', height: 26, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 13, padding: '0 24px 0 8px', outline: 'none',
              fontFamily: 'inherit', transition: 'border-color 150ms',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--border-light)'; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="codicon codicon-close"
              style={{
                position: 'absolute', right: 4, top: 4, fontSize: 12, color: 'var(--fg-secondary)',
                background: 'transparent', border: 'none', cursor: 'pointer', padding: 2,
              }}
            />
          )}
        </div>

        {/* Category Filters */}
        <div className="flex items-center" style={{ gap: 4, marginBottom: 8, flexWrap: 'wrap' }}>
          {(['All', 'Installed', 'Recommended', 'Themes', 'Debuggers'] as CategoryFilter[]).map(cat => (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              style={{
                padding: '2px 8px', fontSize: 11, borderRadius: 3, fontFamily: 'inherit', cursor: 'pointer',
                border: activeFilter === cat ? 'none' : '1px solid var(--border)',
                background: activeFilter === cat ? 'var(--accent-blue)' : 'transparent',
                color: activeFilter === cat ? '#FFFFFF' : 'var(--fg-secondary)',
                transition: 'background 80ms, color 80ms, border 80ms',
                whiteSpace: 'nowrap',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Extension Cards */}
        {filteredExtensions.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--fg-muted)', textAlign: 'center', marginTop: 40 }}>
            <span className="codicon codicon-search" style={{ fontSize: 24, display: 'block', marginBottom: 8, color: 'var(--fg-secondary)' }} />
            No extensions found
            <button
              onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
              style={{
                display: 'block', margin: '8px auto 0', padding: '4px 12px', background: 'var(--accent-blue)',
                color: '#FFFFFF', border: 'none', fontSize: 12, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
              }}
            >
              Clear Filters
            </button>
          </div>
        )}

        {filteredExtensions.map(ext => (
          <ExtensionCard
            key={ext.id}
            ext={ext}
            onClick={() => setSelectedExtensionId(ext.id)}
            onInstall={() => !ext.installed ? handleInstall(ext.id) : handleUninstall(ext.id)}
            isInstalling={installingIds.has(ext.id)}
            isUninstallConfirm={uninstallConfirmId === ext.id}
            onCancelUninstall={handleCancelUninstall}
          />
        ))}
      </div>
    </div>
  );
}

function ExtensionCard({
  ext,
  onClick,
  onInstall,
  isInstalling,
  isUninstallConfirm,
  onCancelUninstall,
}: {
  ext: ExtensionData;
  onClick: () => void;
  onInstall: () => void;
  isInstalling: boolean;
  isUninstallConfirm: boolean;
  onCancelUninstall: () => void;
}) {
  const [hoverInstalled, setHoverInstalled] = useState(false);

  return (
    <div
      className="flex"
      style={{
        padding: '8px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer',
        gap: 8, alignItems: 'flex-start',
      }}
      onClick={onClick}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-hover)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
    >
      {/* Icon */}
      <div
        className="flex items-center justify-center shrink-0"
        style={{
          width: 40, height: 40, borderRadius: 4, background: ext.iconColor,
          color: '#FFFFFF', fontSize: 14, fontWeight: 700, flexShrink: 0,
        }}
      >
        {ext.iconLetter}
      </div>

      {/* Info */}
      <div className="flex-1" style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, color: 'var(--fg-primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {ext.name}
        </div>
        <div style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>
          {ext.publisher}
        </div>
        <div style={{ fontSize: 11, color: 'var(--fg-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {ext.description}
        </div>
        <div className="flex items-center" style={{ gap: 8, marginTop: 2 }}>
          <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>
            <span className="codicon codicon-star-full" style={{ fontSize: 10, color: '#CCA700' }} /> {ext.rating}
          </span>
          <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>
            <span className="codicon codicon-cloud-download" style={{ fontSize: 10 }} /> {ext.downloadCount}
          </span>
        </div>
      </div>

      {/* Install Button */}
      <div style={{ flexShrink: 0, paddingTop: 4 }} onClick={(e) => e.stopPropagation()}>
        {isInstalling ? (
          <div className="flex items-center" style={{ gap: 4, padding: '2px 8px' }}>
            <Spinner size={12} />
            <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>Installing...</span>
          </div>
        ) : isUninstallConfirm ? (
          <div className="flex items-center" style={{ gap: 4 }}>
            <button
              onClick={onInstall}
              style={{
                padding: '2px 8px', background: 'var(--error)', color: '#FFFFFF', border: 'none',
                fontSize: 11, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
              }}
            >
              Yes
            </button>
            <button
              onClick={onCancelUninstall}
              style={{
                padding: '2px 8px', background: 'transparent', color: 'var(--fg-secondary)', border: '1px solid var(--border)',
                fontSize: 11, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
              }}
            >
              No
            </button>
          </div>
        ) : ext.installed ? (
          <button
            onClick={onInstall}
            onMouseEnter={() => setHoverInstalled(true)}
            onMouseLeave={() => setHoverInstalled(false)}
            style={{
              padding: '2px 12px', background: hoverInstalled ? 'rgba(244,135,113,0.1)' : 'transparent',
              color: hoverInstalled ? 'var(--error)' : 'var(--accent-blue)',
              border: `1px solid ${hoverInstalled ? 'var(--error)' : 'var(--accent-blue)'}`,
              fontSize: 11, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
              transition: 'all 80ms',
            }}
          >
            {hoverInstalled ? 'Uninstall' : 'Installed'}
          </button>
        ) : (
          <button
            onClick={onInstall}
            style={{
              padding: '2px 12px', background: 'var(--accent-blue)', color: '#FFFFFF', border: 'none',
              fontSize: 11, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
              transition: 'background 80ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#1177BB'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent-blue)'; }}
          >
            Install
          </button>
        )}
      </div>
    </div>
  );
}

function ExtensionDetailView({
  ext,
  onBack,
  detailTab,
  onTabChange,
  isInstalling,
  isUninstallConfirm,
  onInstall,
  onCancelUninstall,
}: {
  ext: ExtensionData;
  onBack: () => void;
  detailTab: 'details' | 'features' | 'changelog';
  onTabChange: (tab: 'details' | 'features' | 'changelog') => void;
  isInstalling: boolean;
  isUninstallConfirm: boolean;
  onInstall: () => void;
  onCancelUninstall: () => void;
}) {
  const [hoverInstalled, setHoverInstalled] = useState(false);

  return (
    <div className="flex flex-col h-full">
      {/* Back button */}
      <div
        className="flex items-center"
        style={{ height: 35, padding: '0 12px', gap: 6, borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
        onClick={onBack}
      >
        <span className="codicon codicon-chevron-left" style={{ fontSize: 14, color: 'var(--fg-secondary)' }} />
        <span style={{ fontSize: 12, color: 'var(--fg-secondary)' }}>Back</span>
      </div>

      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div style={{ padding: 16, display: 'flex', gap: 12 }}>
          <div
            className="flex items-center justify-center shrink-0"
            style={{
              width: 64, height: 64, borderRadius: 6, background: ext.iconColor,
              color: '#FFFFFF', fontSize: 22, fontWeight: 700, flexShrink: 0,
            }}
          >
            {ext.iconLetter}
          </div>
          <div className="flex-1" style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, color: 'var(--fg-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {ext.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--fg-secondary)', marginTop: 2 }}>
              {ext.publisher}
            </div>
            <div className="flex items-center" style={{ gap: 8, marginTop: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>
                <span className="codicon codicon-star-full" style={{ fontSize: 10, color: '#CCA700' }} /> {ext.rating}
              </span>
              <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>
                <span className="codicon codicon-cloud-download" style={{ fontSize: 10 }} /> {ext.downloadCount}
              </span>
              <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>v{ext.version}</span>
            </div>
            {/* Install button */}
            <div style={{ marginTop: 8 }}>
              {isInstalling ? (
                <div className="flex items-center" style={{ gap: 6 }}>
                  <Spinner size={14} />
                  <span style={{ fontSize: 12, color: 'var(--fg-secondary)' }}>Installing...</span>
                </div>
              ) : isUninstallConfirm ? (
                <div className="flex items-center" style={{ gap: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--fg-primary)' }}>Are you sure?</span>
                  <button
                    onClick={onInstall}
                    style={{
                      padding: '4px 16px', background: 'var(--error)', color: '#FFFFFF', border: 'none',
                      fontSize: 12, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
                    }}
                  >
                    Yes
                  </button>
                  <button
                    onClick={onCancelUninstall}
                    style={{
                      padding: '4px 16px', background: 'transparent', color: 'var(--fg-secondary)', border: '1px solid var(--border)',
                      fontSize: 12, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
                    }}
                  >
                    No
                  </button>
                </div>
              ) : ext.installed ? (
                <button
                  onClick={onInstall}
                  onMouseEnter={() => setHoverInstalled(true)}
                  onMouseLeave={() => setHoverInstalled(false)}
                  style={{
                    padding: '6px 24px', background: hoverInstalled ? 'rgba(244,135,113,0.1)' : 'transparent',
                    color: hoverInstalled ? 'var(--error)' : 'var(--accent-blue)',
                    border: `1px solid ${hoverInstalled ? 'var(--error)' : 'var(--accent-blue)'}`,
                    fontSize: 12, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
                    transition: 'all 80ms',
                  }}
                >
                  {hoverInstalled ? 'Uninstall' : 'Installed'}
                </button>
              ) : (
                <button
                  onClick={onInstall}
                  style={{
                    padding: '6px 24px', background: 'var(--accent-blue)', color: '#FFFFFF', border: 'none',
                    fontSize: 12, cursor: 'pointer', borderRadius: 3, fontFamily: 'inherit',
                    transition: 'background 80ms',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#1177BB'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--accent-blue)'; }}
                >
                  Install
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ borderBottom: '1px solid var(--border)', height: 35 }}>
          {(['details', 'features', 'changelog'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className="flex items-center justify-center"
              style={{
                padding: '0 16px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.05em', color: detailTab === tab ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                background: 'transparent', border: 'none', borderBottom: detailTab === tab ? '1px solid var(--fg-primary)' : '1px solid transparent',
                cursor: 'pointer', fontFamily: 'inherit',
                transition: 'color 80ms',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{ padding: 12 }}>
          {detailTab === 'details' && (
            <div>
              <div style={{ fontSize: 13, color: 'var(--fg-primary)', lineHeight: 1.6, marginBottom: 16 }}>
                {ext.details || ext.description}
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg-primary)', marginBottom: 6 }}>Category</div>
                <span style={{
                  fontSize: 11, color: 'var(--fg-secondary)', background: 'var(--bg-quaternary)',
                  padding: '2px 8px', borderRadius: 3,
                }}>
                  {ext.category}
                </span>
              </div>
              {ext.isReal && (
                <div style={{
                  padding: '8px 12px', background: 'rgba(46,160,67,0.1)', border: '1px solid rgba(46,160,67,0.3)',
                  borderRadius: 3, marginTop: 12,
                }}>
                  <span style={{ fontSize: 12, color: '#89D185' }}>
                    <span className="codicon codicon-check" style={{ fontSize: 12, marginRight: 4 }} />
                    This extension has full editor integration
                  </span>
                </div>
              )}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg-primary)', marginBottom: 6 }}>More Info</div>
                <div style={{ fontSize: 11, color: 'var(--fg-secondary)', lineHeight: 1.8 }}>
                  <div>Version: {ext.version}</div>
                  <div>Publisher: {ext.publisher}</div>
                  <div>Last updated: 2024-06-15</div>
                  <div>Identifier: {ext.id}</div>
                </div>
              </div>
            </div>
          )}
          {detailTab === 'features' && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg-primary)', marginBottom: 8 }}>Key Features</div>
              {(ext.features || ['Feature documentation coming soon...']).map((feature, idx) => (
                <div key={idx} className="flex items-center" style={{ gap: 8, padding: '4px 0' }}>
                  <span className="codicon codicon-check" style={{ fontSize: 12, color: '#89D185', flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: 'var(--fg-primary)' }}>{feature}</span>
                </div>
              ))}
            </div>
          )}
          {detailTab === 'changelog' && (
            <div>
              {(ext.changelog || [{ version: ext.version, date: '2024-06-15', changes: ['Initial release'] }]).map((entry, idx) => (
                <div key={idx} style={{ marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                  <div className="flex items-center" style={{ gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg-primary)' }}>v{entry.version}</span>
                    <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>{entry.date}</span>
                  </div>
                  {entry.changes.map((change, cidx) => (
                    <div key={cidx} className="flex items-start" style={{ gap: 8, padding: '2px 0' }}>
                      <span style={{ fontSize: 8, color: 'var(--fg-muted)', marginTop: 4 }}>●</span>
                      <span style={{ fontSize: 12, color: 'var(--fg-secondary)' }}>{change}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Spinner({ size = 12 }: { size?: number }) {
  return (
    <div
      style={{
        width: size, height: size,
        border: `2px solid var(--fg-secondary)`,
        borderTopColor: 'transparent',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
      }}
    />
  );
}
