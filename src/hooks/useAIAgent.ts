import { useState, useCallback, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { ClaudeMessage, ClaudeTool, AIModel } from '@/types';

const STREAMING_DELAY = 30;

const mockToolCalls: ClaudeTool[] = [
  { id: 'tool-1', name: 'Read', args: { file: 'src/App.tsx' }, output: "import { useState } from 'react';\nimport './App.css';\n\nfunction App() {\n  const [count, setCount] = useState(0);\n  return (\n    <div className=\"App\">\n      <h1>Hello World</h1>\n    </div>\n  );\n}\n\nexport default App;", status: 'completed', expanded: false },
  { id: 'tool-2', name: 'Bash', args: { command: 'npm test' }, output: 'Test Suites: 5 passed, 5 total\nTests:       23 passed, 23 total\nSnapshots:   0 total\nTime:        2.341s', status: 'completed', expanded: false },
  { id: 'tool-3', name: 'Edit', args: { file: 'src/utils.ts', old: 'export const add = (a, b) => a + b;', new: 'export const add = (a: number, b: number): number => a + b;' }, output: undefined, status: 'completed', expanded: false },
];

const slashCommands = [
  { id: 'explain', label: '/explain', description: 'Explain the current file', example: 'Explain how this component works' },
  { id: 'fix', label: '/fix', description: 'Fix bugs in the current file', example: 'Fix the type error in this file' },
  { id: 'test', label: '/test', description: 'Generate tests for the current file', example: 'Generate unit tests for this component' },
  { id: 'doc', label: '/doc', description: 'Generate documentation', example: 'Write JSDoc comments for these functions' },
  { id: 'refactor', label: '/refactor', description: 'Suggest refactoring', example: 'Refactor this to use custom hooks' },
  { id: 'help', label: '/help', description: 'Show available commands', example: 'List all available commands' },
];

function generateMockResponse(command: string, filename: string | null): string {
  const fn = filename || 'Untitled';

  const responses: Record<string, string[]> = {
    explain: [
      `This file (**\`${fn}\`**) is a React component that defines the main application structure.`,
      ``,
      `It uses the following hooks and patterns:`,
      `1. **useState** for local state management`,
      `2. **useEffect** for side effects and lifecycle handling`,
      `3. The component follows the container/presenter pattern for clean separation of concerns`,
      ``,
      `The file imports dependencies at the top, defines the component function, and exports it as the default export. Would you like me to explain any specific part in more detail?`,
    ],
    fix: [
      `I found a potential issue in **\`${fn}\`**. Here's the fix:`,
      ``,
      `\`\`\`typescript`,
      `// Add proper null checks and type safety`,
      `interface Props {`,
      `  title: string;`,
      `  onAction?: () => void;`,
      `  items?: string[];`,
      `}`,
      ``,
      `export const Component: React.FC<Props> = ({`,
      `  title,`,
      `  onAction,`,
      `  items = [] // Default value prevents undefined`,
      `}) => {`,
      `  const handleClick = () => {`,
      `    onAction?.(); // Optional chaining prevents runtime error`,
      `  };`,
      ``,
      `  return (`,
      `    <div className="p-4">`,
      `      <h2>{title}</h2>`,
      `      {items.map((item) => (`,
      `        <span key={item}>{item}</span>`,
      `      ))}`,
      `      <button onClick={handleClick}>Click</button>`,
      `    </div>`,
      `  );`,
      `};`,
      `\`\`\``,
      ``,
      `The main changes are:`,
      `- Added null check for the optional \`onAction\` parameter using optional chaining`,
      `- Used default parameter \`items = []\` to prevent undefined errors`,
      `- Added proper TypeScript generics and interface definitions`,
      ``,
      `Would you like me to apply these changes?`,
    ],
    test: [
      `Here's a test suite for **\`${fn}\`**:`,
      ``,
      `\`\`\`typescript`,
      `import { render, screen, fireEvent } from '@testing-library/react';`,
      `import { describe, it, expect, vi } from 'vitest';`,
      `import { Component } from './${fn.replace(/\\.[^.]+$/, '')}';`,
      ``,
      `describe('${fn} Component', () => {`,
      `  it('renders correctly with default props', () => {`,
      `    render(<Component title="Test" />);`,
      `    expect(screen.getByText('Test')).toBeInTheDocument();`,
      `  });`,
      ``,
      `  it('calls onAction when button is clicked', () => {`,
      `    const handleAction = vi.fn();`,
      `    render(<Component title="Test" onAction={handleAction} />);`,
      `    fireEvent.click(screen.getByText('Click'));`,
      `    expect(handleAction).toHaveBeenCalledTimes(1);`,
      `  });`,
      ``,
      `  it('renders all items', () => {`,
      `    render(<Component title="Test" items={['a', 'b', 'c']} />);`,
      `    expect(screen.getByText('a')).toBeInTheDocument();`,
      `    expect(screen.getByText('b')).toBeInTheDocument();`,
      `    expect(screen.getByText('c')).toBeInTheDocument();`,
      `  });`,
      `});`,
      `\`\`\``,
      ``,
      `This covers the basic rendering test, interaction test, and list rendering. Would you like me to add more test cases?`,
    ],
    doc: [
      `Here's the generated documentation for **\`${fn}\`**:`,
      ``,
      `\`\`\`typescript`,
      `/**`,
      ` * ${fn.replace(/\\.[^.]+$/, '')} Component`,
      ` * `,
      ` * @description Main application component that serves as the entry`,
      ` * point for the React application. Handles global state and routing.`,
      ` * `,
      ` * @example`,
      ` * // Basic usage`,
      ` * <App />`,
      ` * `,
      ` * @see {@link https://react.dev/reference/react} for React docs`,
      ` * `,
      ` * @returns {JSX.Element} The rendered application component`,
      ` */`,
      `\`\`\``,
      ``,
      `I've added comprehensive JSDoc comments including description, usage examples, parameter types, and return type annotations. Would you like me to add anything else?`,
    ],
    refactor: [
      `Here's a refactored version of **\`${fn}\`**:`,
      ``,
      `\`\`\`typescript`,
      `// Extract custom hook for cleaner component logic`,
      `const useCounter = (initial = 0) => {`,
      `  const [count, setCount] = useState(initial);`,
      `  const increment = useCallback(() => setCount(c => c + 1), []);`,
      `  const decrement = useCallback(() => setCount(c => c - 1), []);`,
      `  const reset = useCallback(() => setCount(initial), [initial]);`,
      `  return { count, increment, decrement, reset };`,
      `};`,
      ``,
      `// Extract presentational component`,
      `const CounterDisplay = ({`,
      `  count,`,
      `  label`,
      `}: { count: number; label: string }) => (`,
      `  <div className="counter">`,
      `    <span className="label">{label}</span>`,
      `    <span className="value">{count}</span>`,
      `  </div>`,
      `);`,
      ``,
      `// Main container component`,
      `export const Counter = ({`,
      `  initialCount = 0,`,
      `  label = 'Count'`,
      `}: {`,
      `  initialCount?: number;`,
      `  label?: string;`,
      `}) => {`,
      `  const { count, increment, decrement, reset } =`,
      `    useCounter(initialCount);`,
      `  `,
      `  return (`,
      `    <div>`,
      `      <CounterDisplay count={count} label={label} />`,
      `      <button onClick={increment}>+</button>`,
      `      <button onClick={decrement}>-</button>`,
      `      <button onClick={reset}>Reset</button>`,
      `    </div>`,
      `  );`,
      `};`,
      `\`\`\``,
      ``,
      `Key improvements:`,
      `- Extracted business logic into \`useCounter\` custom hook`,
      `- Separated presentational \`CounterDisplay\` component`,
      `- Used \`useCallback\` for memoized handlers`,
      `- Better TypeScript typing with optional props`,
      ``,
      `Would you like me to apply these changes?`,
    ],
    help: [
      `Here are the available slash commands:`,
      ``,
      ...slashCommands.map(cmd => `- **${cmd.label}** — ${cmd.description}`),
      ``,
      `Just type \`/\` followed by the command name. For example: \`/explain\` will explain the current file.`,
    ],
  };

  const cmdKey = command.replace('/', '').trim();
  const lines = responses[cmdKey] || responses['explain'];
  return lines.join('\n');
}

export function useAIAgent(currentFile: string | null) {
  const [messages, setMessages] = useState<ClaudeMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedModel, setSelectedModel] = useState<AIModel>('claude-sonnet-4');
  const streamingRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load messages from IndexedDB on mount
  useEffect(() => {
    async function loadMessages() {
      try {
        const { openDB } = await import('idb');
        const db = await openDB('vscode-web-clone', 1);
        if (!db.objectStoreNames.contains('claudeRepl')) return;
        const tx = db.transaction('claudeRepl', 'readonly');
        const all = await tx.store.getAll();
        if (all.length > 0) {
          const loaded = all.map((m: any) => ({
            id: String(m.id),
            role: m.role as 'user' | 'assistant' | 'system',
            content: m.content,
            timestamp: m.timestamp,
          }));
          setMessages(loaded);
        }
      } catch {
        // Silently fail if DB not available
      }
    }
    loadMessages();
  }, []);

  const persistMessages = useCallback(async (msgs: ClaudeMessage[]) => {
    try {
      const { openDB } = await import('idb');
      const db = await openDB('vscode-web-clone', 1);
      if (!db.objectStoreNames.contains('claudeRepl')) return;
      const tx = db.transaction('claudeRepl', 'readwrite');
      await tx.store.clear();
      for (const m of msgs) {
        await tx.store.put({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        });
      }
      await tx.done;
    } catch {
      // Silently fail
    }
  }, []);

  const detectSlashCommand = useCallback((content: string): string | null => {
    const trimmed = content.trim();
    if (trimmed.startsWith('/')) {
      const cmd = trimmed.split(' ')[0].toLowerCase();
      const validCommands = slashCommands.map(c => c.label);
      if (validCommands.includes(cmd)) return cmd;
    }
    return null;
  }, []);

  const streamText = useCallback((
    messageId: string,
    fullText: string,
    onComplete?: () => void
  ) => {
    streamingRef.current = true;

    // Reveal words progressively for realistic streaming feel
    const words = fullText.split(/(\s+|[{}();,=<>])/g).filter(Boolean);
    let wordIndex = 0;

    intervalRef.current = setInterval(() => {
      if (!streamingRef.current) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        return;
      }

      // Add 1-3 tokens per tick for realistic speed
      const chunkSize = Math.random() > 0.7 ? 2 : 1;
      for (let i = 0; i < chunkSize; i++) {
        if (wordIndex >= words.length) break;
        wordIndex++;
      }

      const partialText = words.slice(0, wordIndex).join('');
      setMessages(prev =>
        prev.map(m =>
          m.id === messageId
            ? { ...m, content: partialText, isStreaming: true }
            : m
        )
      );

      if (wordIndex >= words.length) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        streamingRef.current = false;
        setMessages(prev =>
          prev.map(m =>
            m.id === messageId
              ? { ...m, content: fullText, isStreaming: false }
              : m
          )
        );
        setIsStreaming(false);
        onComplete?.();
      }
    }, STREAMING_DELAY);
  }, []);

  const sendMessage = useCallback((content: string) => {
    if (!content.trim()) return;

    // Stop any ongoing streaming
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    streamingRef.current = false;

    // Add user message
    const userMessage: ClaudeMessage = {
      id: uuidv4(),
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };

    const slashCmd = detectSlashCommand(content);
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    persistMessages(updatedMessages);

    // Generate AI response
    setIsStreaming(true);

    const aiMessageId = uuidv4();
    const aiMessage: ClaudeMessage = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
      tools: slashCmd ? mockToolCalls : undefined,
    };

    setMessages(prev => [...prev, aiMessage]);

    // Generate response content based on command or default
    let responseText: string;
    if (slashCmd) {
      responseText = generateMockResponse(slashCmd, currentFile);
    } else {
      // General conversation responses
      const generalResponses = [
        `I'll help you with that. Looking at the current context in **\`${currentFile || 'your workspace'}\`**, I can see this is a TypeScript/React project.`,
        ``,
        `Here's what I found: The project uses Vite as the build tool with React 19 and TypeScript 5.7. The main application entry point is in \`src/main.tsx\` which renders the root App component.`,
        ``,
        `Would you like me to:`,
        `- Explain a specific file or component?`,
        `- Generate new code?`,
        `- Fix any issues?`,
        `- Write tests?`,
        ``,
        `Just let me know how I can help!`,
      ];
      responseText = generalResponses.join('\n');
    }

    // Small delay before streaming starts (simulating API call)
    setTimeout(() => {
      streamText(aiMessageId, responseText, () => {
        setMessages(prev => {
          persistMessages(prev);
          return prev;
        });
      });
    }, 400);
  }, [messages, currentFile, detectSlashCommand, streamText, persistMessages]);

  const stopStreaming = useCallback(() => {
    streamingRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsStreaming(false);
    setMessages(prev =>
      prev.map(m =>
        m.isStreaming ? { ...m, isStreaming: false } : m
      )
    );
  }, []);

  const clearConversation = useCallback(() => {
    stopStreaming();
    setMessages([]);
    // Also clear IndexedDB
    (async () => {
      try {
        const { openDB } = await import('idb');
        const db = await openDB('vscode-web-clone', 1);
        if (!db.objectStoreNames.contains('claudeRepl')) return;
        const tx = db.transaction('claudeRepl', 'readwrite');
        await tx.store.clear();
        await tx.done;
      } catch {
        // Silently fail
      }
    })();
  }, [stopStreaming]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return {
    messages,
    isStreaming,
    selectedModel,
    setSelectedModel,
    sendMessage,
    stopStreaming,
    clearConversation,
    slashCommands,
  };
}
