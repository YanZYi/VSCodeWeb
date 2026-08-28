import { useState, useRef, useEffect, useCallback } from 'react';
import { useAIAgent } from '@/hooks/useAIAgent';
import AIChatMessage from './AIChatMessage';
import type { AIModel } from '@/types';

interface AIAgentPanelProps {
  currentFile: string | null;
  onClose?: () => void;
}

const models: { id: AIModel; label: string }[] = [
  { id: 'claude-opus-4-7', label: 'Claude Opus 4.7' },
  { id: 'claude-sonnet-4', label: 'Claude Sonnet 4' },
  { id: 'gpt-4o', label: 'GPT-4o' },
];

export default function AIAgentPanel({ currentFile, onClose }: AIAgentPanelProps) {
  const {
    messages,
    isStreaming,
    selectedModel,
    setSelectedModel,
    sendMessage,
    stopStreaming,
    clearConversation,
    slashCommands,
  } = useAIAgent(currentFile);

  const [inputValue, setInputValue] = useState('');
  const [showSlashCommands, setShowSlashCommands] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  }, [inputValue]);

  const handleSend = useCallback(() => {
    if (!inputValue.trim() || isStreaming) return;
    sendMessage(inputValue.trim());
    setInputValue('');
    setShowSlashCommands(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [inputValue, isStreaming, sendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape') {
      setShowSlashCommands(false);
      setShowModelDropdown(false);
    }
  }, [handleSend]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInputValue(value);

    // Detect slash commands
    const lastLine = value.split('\n').pop() || '';
    if (lastLine.startsWith('/')) {
      setShowSlashCommands(true);
      setSlashFilter(lastLine);
    } else {
      setShowSlashCommands(false);
      setSlashFilter('');
    }
  }, []);

  const handleSlashSelect = useCallback((command: string) => {
    const lines = inputValue.split('\n');
    lines[lines.length - 1] = command + ' ';
    setInputValue(lines.join('\n'));
    setShowSlashCommands(false);
    textareaRef.current?.focus();
  }, [inputValue]);

  const filteredCommands = slashCommands.filter(cmd =>
    cmd.label.toLowerCase().startsWith((slashFilter || '/').toLowerCase())
  );

  // Estimate token count (rough approximation: 1 token ~= 4 chars)
  const tokenCount = Math.ceil(inputValue.length / 4);
  const contextTokens = currentFile ? 150 : 0; // Rough estimate for file context

  return (
    <div
      className="flex flex-col h-full"
      style={{
        background: 'var(--bg-secondary)',
        borderLeft: '1px solid var(--border)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between shrink-0"
        style={{
          height: 35,
          padding: '0 12px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="flex items-center" style={{ gap: 8 }}>
          <span className="codicon codicon-copilot" style={{ fontSize: 14, color: '#007ACC' }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            AI Agent
          </span>
        </div>

        <div className="flex items-center" style={{ gap: 6 }}>
          {/* Model selector */}
          <div style={{ position: 'relative' }}>
            <button
              className="flex items-center"
              onClick={() => setShowModelDropdown(prev => !prev)}
              style={{
                gap: 4,
                padding: '2px 8px',
                fontSize: 11,
                color: '#858585',
                background: '#2D2D30',
                border: '1px solid #454545',
                borderRadius: 3,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {models.find(m => m.id === selectedModel)?.label}
              <span className={`codicon ${showModelDropdown ? 'codicon-chevron-up' : 'codicon-chevron-down'}`} style={{ fontSize: 10 }} />
            </button>

            {showModelDropdown && (
              <>
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99,
                  }}
                  onClick={() => setShowModelDropdown(false)}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 4,
                    background: '#2D2D30',
                    border: '1px solid #454545',
                    borderRadius: 4,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.36)',
                    zIndex: 100,
                    minWidth: 160,
                    overflow: 'hidden',
                  }}
                >
                  {models.map(model => (
                    <button
                      key={model.id}
                      className="flex items-center w-full"
                      onClick={() => {
                        setSelectedModel(model.id);
                        setShowModelDropdown(false);
                      }}
                      style={{
                        gap: 8,
                        padding: '6px 12px',
                        fontSize: 12,
                        color: selectedModel === model.id ? '#D4D4D4' : '#858585',
                        background: selectedModel === model.id ? '#094771' : 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        textAlign: 'left',
                      }}
                      onMouseEnter={e => {
                        if (selectedModel !== model.id) e.currentTarget.style.background = '#3C3C3C';
                      }}
                      onMouseLeave={e => {
                        if (selectedModel !== model.id) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {selectedModel === model.id && (
                        <span className="codicon codicon-check" style={{ fontSize: 12 }} />
                      )}
                      {model.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Clear chat */}
          <button
            onClick={clearConversation}
            title="Clear conversation"
            style={{
              padding: 2,
              background: 'transparent',
              border: 'none',
              color: '#858585',
              cursor: 'pointer',
              borderRadius: 3,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#3C3C3C'; e.currentTarget.style.color = '#D4D4D4'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#858585'; }}
          >
            <span className="codicon codicon-clear-all" style={{ fontSize: 14 }} />
          </button>

          {/* Close */}
          {onClose && (
            <button
              onClick={onClose}
              title="Close AI Agent"
              style={{
                padding: 2,
                background: 'transparent',
                border: 'none',
                color: '#858585',
                cursor: 'pointer',
                borderRadius: 3,
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#3C3C3C'; e.currentTarget.style.color = '#D4D4D4'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#858585'; }}
            >
              <span className="codicon codicon-close" style={{ fontSize: 14 }} />
            </button>
          )}
        </div>
      </div>

      {/* Chat history */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto"
        style={{
          padding: '8px 0',
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--scrollbar-thumb) var(--scrollbar)',
        }}
      >
        {messages.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center"
            style={{ height: '100%', padding: '0 24px', textAlign: 'center' }}
          >
            <span className="codicon codicon-copilot" style={{ fontSize: 48, color: '#3C3C3C', marginBottom: 16 }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: '#858585', marginBottom: 8 }}>
              AI Assistant
            </div>
            <div style={{ fontSize: 12, color: '#6E6E6E', lineHeight: 1.5, maxWidth: 240 }}>
              Ask me to explain, fix, test, or generate code.
              Use slash commands like /explain or /fix.
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-col" style={{ gap: 6, marginTop: 16, width: '100%' }}>
              {[
                { cmd: '/explain', desc: 'Explain current file' },
                { cmd: '/fix', desc: 'Fix issues' },
                { cmd: '/test', desc: 'Generate tests' },
              ].map(item => (
                <button
                  key={item.cmd}
                  className="flex items-center justify-between w-full"
                  onClick={() => handleSlashSelect(item.cmd)}
                  style={{
                    padding: '6px 12px',
                    background: '#2D2D30',
                    border: '1px solid #454545',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#5A5A5A'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#454545'; }}
                >
                  <span style={{ fontSize: 12, color: '#007ACC', fontWeight: 500 }}>{item.cmd}</span>
                  <span style={{ fontSize: 11, color: '#6E6E6E' }}>{item.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map(message => (
            <AIChatMessage key={message.id} message={message} />
          ))
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input area */}
      <div
        className="shrink-0"
        style={{
          borderTop: '1px solid var(--border)',
          padding: '8px 12px',
          background: 'var(--bg-secondary)',
        }}
      >
        {/* Context indicator */}
        {currentFile && (
          <div className="flex items-center" style={{ gap: 4, marginBottom: 6 }}>
            <span className="codicon codicon-file-code" style={{ fontSize: 10, color: '#6E6E6E' }} />
            <span style={{ fontSize: 10, color: '#6E6E6E' }}>
              Using context: {currentFile}
            </span>
          </div>
        )}

        <div style={{ position: 'relative' }}>
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask AI to explain, generate, or fix code..."
            disabled={isStreaming}
            style={{
              width: '100%',
              minHeight: 36,
              maxHeight: 120,
              padding: '8px 36px 8px 10px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              color: 'var(--fg-primary)',
              fontSize: 13,
              fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
              lineHeight: 1.4,
              resize: 'none',
              outline: 'none',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-light)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          />

          {/* Send / Stop button */}
          <button
            onClick={isStreaming ? stopStreaming : handleSend}
            title={isStreaming ? 'Stop' : 'Send'}
            style={{
              position: 'absolute',
              right: 8,
              bottom: 8,
              padding: 4,
              background: isStreaming ? '#572A20' : '#094771',
              border: 'none',
              borderRadius: 4,
              color: isStreaming ? '#F48771' : '#D4D4D4',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onMouseEnter={e => {
              if (isStreaming) e.currentTarget.style.background = '#7A3A30';
              else e.currentTarget.style.background = '#1177BB';
            }}
            onMouseLeave={e => {
              if (isStreaming) e.currentTarget.style.background = '#572A20';
              else e.currentTarget.style.background = '#094771';
            }}
          >
            <span
              className={`codicon ${isStreaming ? 'codicon-debug-stop' : 'codicon-send'}`}
              style={{ fontSize: 14 }}
            />
          </button>
        </div>

        {/* Footer: token count + shortcuts */}
        <div className="flex items-center justify-between" style={{ marginTop: 4, padding: '0 2px' }}>
          <span style={{ fontSize: 10, color: '#6E6E6E' }}>
            {tokenCount > 0 ? `~${tokenCount} tokens` : ''}
            {contextTokens > 0 && tokenCount > 0 ? ` + ${contextTokens} context` : ''}
            {contextTokens > 0 && tokenCount === 0 ? `~${contextTokens} context tokens` : ''}
          </span>
          <span style={{ fontSize: 10, color: '#6E6E6E' }}>
            {isStreaming ? 'Streaming...' : 'Enter to send, Shift+Enter for newline'}
          </span>
        </div>

        {/* Slash commands dropdown */}
        {showSlashCommands && filteredCommands.length > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: '100%',
              left: 12,
              right: 12,
              marginBottom: 4,
              background: '#2D2D30',
              border: '1px solid #454545',
              borderRadius: 4,
              boxShadow: '0 -2px 8px rgba(0,0,0,0.36)',
              zIndex: 100,
              maxHeight: 220,
              overflow: 'auto',
            }}
          >
            {filteredCommands.map(cmd => (
              <button
                key={cmd.id}
                className="flex flex-col w-full"
                onClick={() => handleSlashSelect(cmd.label)}
                style={{
                  padding: '6px 12px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid #3C3C3C',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = '#094771'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span className="flex items-center" style={{ gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#007ACC', fontWeight: 600 }}>{cmd.label}</span>
                  <span style={{ fontSize: 11, color: '#858585' }}>{cmd.description}</span>
                </span>
                <span style={{ fontSize: 10, color: '#6E6E6E', marginTop: 2, fontStyle: 'italic' }}>
                  {cmd.example}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
