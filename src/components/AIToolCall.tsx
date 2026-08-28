import { useState, useCallback, memo } from 'react';
import type { ClaudeTool } from '@/types';

interface AIToolCallProps {
  tool: ClaudeTool;
}

const AIToolCall = memo(function AIToolCall({ tool }: AIToolCallProps) {
  const [expanded, setExpanded] = useState(tool.expanded);

  const toggleExpanded = useCallback(() => {
    setExpanded(prev => !prev);
  }, []);

  const statusColor =
    tool.status === 'running' ? '#007ACC' :
    tool.status === 'completed' ? '#89D185' :
    '#F48771';

  const statusIcon =
    tool.status === 'running' ? 'codicon-sync codicon-modifier-spin' :
    tool.status === 'completed' ? 'codicon-check' :
    'codicon-error';

  const formatArgs = () => {
    return Object.entries(tool.args)
      .map(([key, value]) => {
        if (typeof value === 'string' && value.length > 50) {
          return `${key}: "${value.substring(0, 50)}..."`;
        }
        return `${key}: ${JSON.stringify(value)}`;
      })
      .join(', ');
  };

  const renderDiff = () => {
    if (tool.name !== 'Edit' || !tool.args.old || !tool.args.new) return null;

    const oldLines = String(tool.args.old).split('\n');
    const newLines = String(tool.args.new).split('\n');

    return (
      <div
        style={{
          fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
          fontSize: 12,
          lineHeight: 1.5,
          marginTop: 4,
        }}
      >
        {/* Show removed lines */}
        {oldLines.map((line, i) => (
          <div
            key={`old-${i}`}
            className="flex"
            style={{
              background: '#572A20',
              color: '#F14C4C',
              padding: '1px 8px',
            }}
          >
            <span style={{ color: '#F14C4C', minWidth: 20, userSelect: 'none' }}>-</span>
            <span style={{ color: '#D4D4D4', opacity: 0.7 }}>{line}</span>
          </div>
        ))}
        {/* Show added lines */}
        {newLines.map((line, i) => (
          <div
            key={`new-${i}`}
            className="flex"
            style={{
              background: '#244124',
              color: '#2EA043',
              padding: '1px 8px',
            }}
          >
            <span style={{ color: '#2EA043', minWidth: 20, userSelect: 'none' }}>+</span>
            <span style={{ color: '#D4D4D4' }}>{line}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderOutput = () => {
    if (!tool.output) return null;

    if (tool.name === 'Read') {
      return (
        <pre
          style={{
            background: '#1E1E1E',
            border: '1px solid #3C3C3C',
            borderRadius: 4,
            padding: 8,
            fontSize: 12,
            lineHeight: 1.4,
            fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
            color: '#D4D4D4',
            overflow: 'auto',
            maxHeight: 200,
            marginTop: 4,
          }}
        >
          <code>{tool.output}</code>
        </pre>
      );
    }

    if (tool.name === 'Bash') {
      return (
        <pre
          style={{
            background: '#1E1E1E',
            border: '1px solid #3C3C3C',
            borderRadius: 4,
            padding: 8,
            fontSize: 12,
            lineHeight: 1.4,
            fontFamily: '"Cascadia Code", "SF Mono", Monaco, "Courier New", monospace',
            color: '#89D185',
            overflow: 'auto',
            maxHeight: 150,
            marginTop: 4,
          }}
        >
          <code>{tool.output}</code>
        </pre>
      );
    }

    return null;
  };

  return (
    <div
      style={{
        background: '#1E1E1E',
        border: '1px solid #3C3C3C',
        borderRadius: 6,
        margin: '4px 0',
        overflow: 'hidden',
      }}
    >
      {/* Collapsed header - always visible */}
      <button
        className="flex items-center w-full"
        onClick={toggleExpanded}
        style={{
          gap: 8,
          padding: '6px 10px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          fontFamily: 'inherit',
          textAlign: 'left',
          height: 32,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#2D2D30'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        {/* Status indicator */}
        <span
          className={`codicon ${statusIcon}`}
          style={{
            fontSize: 12,
            color: statusColor,
            width: 14,
          }}
        />

        {/* Tool name + args */}
        <span style={{ fontSize: 12, color: '#D4D4D4', fontWeight: 500 }}>
          {tool.name}
        </span>
        <span
          style={{
            fontSize: 11,
            color: '#858585',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
        >
          ({formatArgs()})
        </span>

        {/* Expand/collapse icon */}
        <span
          className={`codicon ${expanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`}
          style={{ fontSize: 12, color: '#858585' }}
        />
      </button>

      {/* Expanded content */}
      {expanded && (
        <div
          style={{
            padding: '0 10px 8px 36px',
            borderTop: '1px solid #3C3C3C',
            animation: 'ai-tool-expand 150ms ease-out',
          }}
        >
          {/* Status badge */}
          <div className="flex items-center" style={{ gap: 6, margin: '6px 0' }}>
            <span
              style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 3,
                background: statusColor + '22',
                color: statusColor,
                textTransform: 'uppercase',
                fontWeight: 600,
                letterSpacing: '0.03em',
              }}
            >
              {tool.status}
            </span>
          </div>

          {/* Tool-specific output */}
          {tool.name === 'Edit' ? renderDiff() : renderOutput()}
        </div>
      )}
    </div>
  );
});

export default AIToolCall;
