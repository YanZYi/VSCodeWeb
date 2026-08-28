import { useState, useCallback, memo } from 'react';
import type { ClaudeMessage } from '@/types';
import AIToolCall from './AIToolCall';

interface AIChatMessageProps {
  message: ClaudeMessage;
}

// Simple syntax highlighter - Monaco-like token colors for Dark+
function SyntaxHighlightedCode({ code, language }: { code: string; language: string }) {
  const highlighted = highlightCode(code, language);
  return (
    <pre
      style={{
        margin: 0,
        padding: '12px 16px',
        overflow: 'auto',
        fontSize: 13,
        lineHeight: 1.5,
        fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
      }}
    >
      <code dangerouslySetInnerHTML={{ __html: highlighted }} />
    </pre>
  );
}

function highlightCode(code: string, _language: string): string {
  // Simple regex-based syntax highlighting for TypeScript/JavaScript
  let html = escapeHtml(code);

  // Keywords
  html = html.replace(
    /\b(import|export|from|const|let|var|function|return|if|else|for|while|switch|case|break|default|try|catch|throw|new|this|class|extends|interface|type|enum|async|await|yield|typeof|instanceof|in|of|as|is)\b/g,
    '<span style="color:#569CD6">$1</span>'
  );

  // Types
  html = html.replace(
    /\b(string|number|boolean|any|void|never|unknown|object|Array|Map|Set|Promise|Record|React\.FC|JSX\.Element|null|undefined|true|false)\b/g,
    '<span style="color:#4EC9B0">$1</span>'
  );

  // Functions
  html = html.replace(
    /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/g,
    '<span style="color:#DCDCAA">$1</span>'
  );

  // Strings
  html = html.replace(
    /(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g,
    '<span style="color:#CE9178">$1$2$3</span>'
  );

  // Comments
  html = html.replace(
    /(\/\/.*$)/gm,
    '<span style="color:#6A9955">$1</span>'
  );

  // JSDoc/Block comments
  html = html.replace(
    /(\/\*[\s\S]*?\*\/)/g,
    '<span style="color:#6A9955">$1</span>'
  );

  // Numbers
  html = html.replace(
    /\b(\d+(?:\.\d+)?)\b/g,
    '<span style="color:#B5CEA8">$1</span>'
  );

  // JSX tags
  html = html.replace(
    /(&lt;\/?)([a-zA-Z][a-zA-Z0-9]*)/g,
    '$1<span style="color:#569CD6">$2</span>'
  );

  return html;
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m] || m);
}

function parseContent(content: string) {
  const parts: Array<{ type: 'text' | 'code'; content: string; language?: string }> = [];
  const regex = /```(\w+)?\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: content.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'code', language: match[1] || 'typescript', content: match[2] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIndex) });
  }

  if (parts.length === 0 && content) {
    parts.push({ type: 'text', content });
  }

  return parts;
}

function InlineCode({ code }: { code: string }) {
  return (
    <code
      style={{
        background: '#1E1E1E',
        padding: '2px 6px',
        borderRadius: 4,
        fontSize: '0.9em',
        color: '#CE9178',
        fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
      }}
    >
      {code}
    </code>
  );
}

function StreamingIndicator() {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: '#007ACC',
        marginLeft: 4,
        animation: 'ai-pulse 1.2s ease-in-out infinite',
      }}
    />
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).catch(() => {
      // Fallback for environments without clipboard API
      const ta = document.createElement('textarea');
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const handleInsert = useCallback(() => {
    // Dispatch a custom event that the editor can listen for
    window.dispatchEvent(new CustomEvent('ai-insert-code', { detail: { code } }));
  }, [code]);

  return (
    <div
      style={{
        background: '#1E1E1E',
        border: '1px solid #3C3C3C',
        borderRadius: 6,
        margin: '8px 0',
        overflow: 'hidden',
      }}
    >
      {/* Code block header */}
      <div
        className="flex items-center justify-between"
        style={{
          height: 36,
          padding: '0 12px',
          background: '#252526',
          borderBottom: '1px solid #3C3C3C',
        }}
      >
        <span style={{ fontSize: 11, color: '#858585', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {language}
        </span>
        <div className="flex items-center" style={{ gap: 4 }}>
          <button
            onClick={handleInsert}
            title="Insert at cursor"
            style={{
              padding: '2px 8px',
              fontSize: 11,
              color: '#D4D4D4',
              background: 'transparent',
              border: '1px solid #454545',
              borderRadius: 3,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#3C3C3C'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            Insert
          </button>
          <button
            onClick={handleCopy}
            title="Copy to clipboard"
            style={{
              padding: '2px 8px',
              fontSize: 11,
              color: copied ? '#89D185' : '#D4D4D4',
              background: 'transparent',
              border: '1px solid #454545',
              borderRadius: 3,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#3C3C3C'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
      {/* Code content */}
      <SyntaxHighlightedCode code={code} language={language} />
    </div>
  );
}

function MessageActions({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(content).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [content]);

  const handleApply = useCallback(() => {
    window.dispatchEvent(new CustomEvent('ai-apply-changes', { detail: { content } }));
  }, [content]);

  return (
    <div className="flex items-center" style={{ gap: 8, marginTop: 8 }}>
      <button
        onClick={handleCopy}
        className="flex items-center"
        style={{
          gap: 4,
          padding: '2px 8px',
          fontSize: 11,
          color: copied ? '#89D185' : '#858585',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
          borderRadius: 3,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#2D2D30'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        <span className="codicon codicon-copy" style={{ fontSize: 12 }} />
        {copied ? 'Copied!' : 'Copy'}
      </button>
      <button
        onClick={handleApply}
        className="flex items-center"
        style={{
          gap: 4,
          padding: '2px 8px',
          fontSize: 11,
          color: '#858585',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
          borderRadius: 3,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#2D2D30'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        <span className="codicon codicon-check" style={{ fontSize: 12 }} />
        Apply
      </button>
    </div>
  );
}

function FormattedText({ text }: { text: string }) {
  // Parse inline markdown: bold, inline code, and bullet points
  const lines = text.split('\n');

  return (
    <>
      {lines.map((line, i) => {
        // Empty line
        if (!line.trim()) {
          return <div key={i} style={{ height: 4 }} />;
        }

        // Check for bullet points
        const bulletMatch = line.match(/^(\s*)[-*]\s(.+)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start" style={{ gap: 6, margin: '2px 0' }}>
              <span style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5 }}>{'\u2022'}</span>
              <span style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5 }}>
                <InlineFormatted text={bulletMatch[2]} />
              </span>
            </div>
          );
        }

        // Numbered list
        const numMatch = line.match(/^(\s*)(\d+)\.\s(.+)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start" style={{ gap: 6, margin: '2px 0' }}>
              <span style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5, minWidth: 16 }}>
                {numMatch[2]}.
              </span>
              <span style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5 }}>
                <InlineFormatted text={numMatch[3]} />
              </span>
            </div>
          );
        }

        return (
          <div key={i} style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5, margin: '2px 0' }}>
            <InlineFormatted text={line} />
          </div>
        );
      })}
    </>
  );
}

function InlineFormatted({ text }: { text: string }) {
  // Parse inline code `...` and bold **...**
  const parts: Array<{ type: 'text' | 'code' | 'bold'; content: string }> = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: text.slice(lastIdx, match.index) });
    }
    const content = match[1];
    if (content.startsWith('`') && content.endsWith('`')) {
      parts.push({ type: 'code', content: content.slice(1, -1) });
    } else if (content.startsWith('**') && content.endsWith('**')) {
      parts.push({ type: 'bold', content: content.slice(2, -2) });
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    parts.push({ type: 'text', content: text.slice(lastIdx) });
  }

  if (parts.length === 0) {
    parts.push({ type: 'text', content: text });
  }

  return (
    <>
      {parts.map((part, i) => {
        if (part.type === 'code') {
          return <InlineCode key={i} code={part.content} />;
        }
        if (part.type === 'bold') {
          return (
            <strong key={i} style={{ fontWeight: 700, color: '#D4D4D4' }}>
              {part.content}
            </strong>
          );
        }
        return <span key={i}>{part.content}</span>;
      })}
    </>
  );
}

const AIChatMessage = memo(function AIChatMessage({ message }: AIChatMessageProps) {
  const isUser = message.role === 'user';
  const parts = !isUser ? parseContent(message.content) : [{ type: 'text' as const, content: message.content }];

  if (isUser) {
    return (
      <div className="flex justify-end" style={{ margin: '8px 0', padding: '0 12px' }}>
        <div
          style={{
            maxWidth: '85%',
            background: '#2D2D30',
            border: '1px solid #454545',
            borderRadius: 8,
            padding: '10px 14px',
          }}
        >
          <span style={{ color: '#D4D4D4', fontSize: 13, lineHeight: 1.5 }}>
            {message.content}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col" style={{ margin: '8px 0', padding: '0 12px' }}>
      {/* AI Avatar / Label */}
      <div className="flex items-center" style={{ gap: 6, marginBottom: 6 }}>
        <span
          className="codicon codicon-copilot"
          style={{ fontSize: 14, color: '#007ACC' }}
        />
        <span style={{ fontSize: 11, color: '#858585', fontWeight: 600 }}>
          AI Assistant
        </span>
        {message.isStreaming && <StreamingIndicator />}
      </div>

      {/* Message content */}
      <div style={{ paddingLeft: 20 }}>
        {parts.map((part, i) =>
          part.type === 'code' ? (
            <CodeBlock key={i} code={part.content} language={part.language || 'typescript'} />
          ) : (
            <FormattedText key={i} text={part.content} />
          )
        )}

        {/* Tool calls */}
        {message.tools && message.tools.length > 0 && (
          <div style={{ marginTop: 8 }}>
            {message.tools.map(tool => (
              <AIToolCall key={tool.id} tool={tool} />
            ))}
          </div>
        )}

        {/* Actions - only show when streaming is complete */}
        {!message.isStreaming && message.content && (
          <MessageActions content={message.content} />
        )}

        {/* Timestamp */}
        {!message.isStreaming && (
          <div style={{ marginTop: 4, fontSize: 10, color: '#6E6E6E' }}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
      </div>
    </div>
  );
});

export default AIChatMessage;
