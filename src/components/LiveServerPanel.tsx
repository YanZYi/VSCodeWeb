import { useState, useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';
import {
  startLiveServer,
  stopLiveServer,
  getLiveServerState,
  isHTMLFile,
  wrapHTMLForPreview,
} from '@/extensions/liveServer';

interface ConsoleMessage {
  type: 'log' | 'error' | 'warn';
  message: string;
  timestamp: number;
}

export default function LiveServerPanel() {
  const activeTab = useAppStore((s) => s.tabs.find((t) => t.id === s.activeTabId));
  const fileContents = useAppStore((s) => s.fileContents);
  const showToast = useAppStore((s) => s.showToast);

  const [isActive, setIsActive] = useState(false);
  const [url, setUrl] = useState('');
  const [consoleMessages, setConsoleMessages] = useState<ConsoleMessage[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [browserSelector, setBrowserSelector] = useState('Chrome');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const isHTML = activeTab ? isHTMLFile(activeTab.path) : false;
  const htmlContent = activeTab ? (fileContents[activeTab.path] || activeTab.content || '') : '';

  useEffect(() => {
    const state = getLiveServerState();
    setIsActive(state.isRunning);
    setUrl(state.url);
  }, []);

  // Listen for console messages from iframe
  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.data && (e.data.type === 'console-log' || e.data.type === 'console-error' || e.data.type === 'console-warn')) {
        setConsoleMessages((prev) => [
          ...prev,
          {
            type: e.data.type === 'console-error' ? 'error' : e.data.type === 'console-warn' ? 'warn' : 'log',
            message: e.data.args,
            timestamp: Date.now(),
          },
        ]);
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Update preview when content changes
  useEffect(() => {
    if (isActive && isHTML && htmlContent && iframeRef.current) {
      const wrapped = wrapHTMLForPreview(htmlContent, url);
      iframeRef.current.srcdoc = wrapped;
    }
  }, [htmlContent, isActive, isHTML, url]);

  const handleGoLive = useCallback(() => {
    if (!activeTab || !isHTML) return;

    if (isActive) {
      stopLiveServer();
      setIsActive(false);
      setUrl('');
      showToast('Live Server stopped');
    } else {
      const state = startLiveServer(activeTab.path, htmlContent);
      setIsActive(true);
      setUrl(state.url);
      setConsoleMessages([]);
      showToast(`Live Server started at ${state.url}`);
    }
  }, [activeTab, isHTML, isActive, htmlContent, showToast]);

  const handleRefresh = useCallback(() => {
    if (iframeRef.current && htmlContent) {
      const wrapped = wrapHTMLForPreview(htmlContent, url);
      iframeRef.current.srcdoc = wrapped;
      setConsoleMessages([]);
    }
  }, [htmlContent, url]);

  const handleClearConsole = useCallback(() => {
    setConsoleMessages([]);
  }, []);

  if (!isHTML) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full"
        style={{ background: 'var(--bg-primary)', color: 'var(--fg-secondary)', fontSize: 13 }}
      >
        <span className="codicon codicon-globe" style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }} />
        <p>Open an HTML file to preview with Live Server</p>
        <p style={{ fontSize: 11, marginTop: 8, opacity: 0.5 }}>
          Click the &quot;Go Live&quot; button in the status bar
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--bg-primary)' }}>
      {/* Toolbar */}
      <div
        className="flex items-center shrink-0"
        style={{
          height: 35,
          padding: '0 8px',
          borderBottom: '1px solid var(--border)',
          gap: 8,
          background: 'var(--bg-secondary)',
        }}
      >
        {/* Go Live / Stop button */}
        <button
          onClick={handleGoLive}
          className="flex items-center gap-1"
          style={{
            padding: '2px 10px',
            fontSize: 12,
            background: isActive ? '#DC3545' : '#28A745',
            color: '#fff',
            border: 'none',
            borderRadius: 3,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          <span className={`codicon ${isActive ? 'codicon-debug-disconnect' : 'codicon-play'}`} style={{ fontSize: 12 }} />
          {isActive ? 'Stop' : 'Go Live'}
        </button>

        {/* Address bar */}
        <div
          className="flex items-center flex-1"
          style={{
            height: 24,
            background: 'var(--bg-primary)',
            border: '1px solid var(--border)',
            borderRadius: 3,
            padding: '0 8px',
            gap: 6,
          }}
        >
          <span className="codicon codicon-lock" style={{ fontSize: 10, color: 'var(--fg-muted)' }} />
          <span
            style={{
              fontSize: 11,
              color: 'var(--fg-secondary)',
              fontFamily: "'Cascadia Code', 'SF Mono', monospace",
              flex: 1,
            }}
          >
            {isActive ? url : 'http://localhost:5500'}
          </span>
        </div>

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          title="Refresh"
          disabled={!isActive}
          style={{
            background: 'transparent',
            border: 'none',
            color: isActive ? 'var(--fg-primary)' : 'var(--fg-muted)',
            cursor: isActive ? 'pointer' : 'default',
            padding: '2px 6px',
            fontSize: 14,
          }}
        >
          <span className="codicon codicon-refresh" />
        </button>

        {/* Browser selector */}
        <select
          value={browserSelector}
          onChange={(e) => setBrowserSelector(e.target.value)}
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border)',
            color: 'var(--fg-secondary)',
            fontSize: 11,
            padding: '2px 4px',
            fontFamily: 'inherit',
            borderRadius: 3,
            outline: 'none',
          }}
        >
          {['Chrome', 'Firefox', 'Safari', 'Edge'].map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        {/* Console toggle */}
        <button
          onClick={() => setShowConsole(!showConsole)}
          title="Toggle Console"
          style={{
            background: showConsole ? 'var(--bg-tertiary)' : 'transparent',
            border: '1px solid var(--border)',
            color: 'var(--fg-secondary)',
            cursor: 'pointer',
            padding: '2px 6px',
            fontSize: 14,
            borderRadius: 3,
          }}
        >
          <span className="codicon codicon-terminal" />
          {consoleMessages.length > 0 && (
            <span
              style={{
                fontSize: 9,
                marginLeft: 2,
                background: '#F14C4C',
                color: '#fff',
                borderRadius: 6,
                padding: '0 3px',
              }}
            >
              {consoleMessages.length}
            </span>
          )}
        </button>
      </div>

      {/* Preview area */}
      <div className="flex-1" style={{ position: 'relative', overflow: 'hidden' }}>
        {isActive ? (
          <iframe
            ref={iframeRef}
            srcDoc={wrapHTMLForPreview(htmlContent, url)}
            title="Live Server Preview"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: '#fff',
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div
            className="flex flex-col items-center justify-center h-full"
            style={{ color: 'var(--fg-secondary)', gap: 12 }}
          >
            <span className="codicon codicon-globe" style={{ fontSize: 64, opacity: 0.15 }} />
            <p style={{ fontSize: 13 }}>Click &quot;Go Live&quot; to start the preview server</p>
            <p style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
              {activeTab?.name} will be served at localhost:5500
            </p>
          </div>
        )}
      </div>

      {/* Console panel */}
      {showConsole && (
        <div
          className="shrink-0"
          style={{
            height: 120,
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            overflow: 'auto',
          }}
        >
          {/* Console toolbar */}
          <div
            className="flex items-center justify-between"
            style={{
              padding: '2px 8px',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--fg-secondary)', fontWeight: 700 }}>
              CONSOLE
            </span>
            <button
              onClick={handleClearConsole}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--fg-muted)',
                cursor: 'pointer',
                fontSize: 11,
                fontFamily: 'inherit',
              }}
            >
              Clear
            </button>
          </div>

          {/* Console messages */}
          <div style={{ padding: '4px 8px', fontFamily: "'Cascadia Code', monospace", fontSize: 11 }}>
            {consoleMessages.length === 0 ? (
              <span style={{ color: 'var(--fg-muted)', fontStyle: 'italic' }}>No console messages</span>
            ) : (
              consoleMessages.map((msg, i) => (
                <div
                  key={i}
                  style={{
                    color:
                      msg.type === 'error'
                        ? '#F14C4C'
                        : msg.type === 'warn'
                        ? '#CCA700'
                        : 'var(--fg-primary)',
                    lineHeight: 1.5,
                  }}
                >
                  {msg.message}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
