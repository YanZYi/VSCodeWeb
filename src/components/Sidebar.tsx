import { useState, useCallback, useRef, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import SearchPanel from '@/components/views/SearchPanel';
import SCMPanel from '@/components/views/SCMPanel';
import ExtensionsPanel from '@/components/views/ExtensionsPanel';
import { BreadcrumbPath, OpenEditors, DraggableFileTreeNode } from '@/components/views/ExplorerExtras';
import AIAgentPanel from './AIAgentPanel';
import AIPanel from './AIPanel';

/* ─── ExplorerView (enhanced) ─── */
function ExplorerView() {
  const files = useAppStore((s) => s.files);
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const openTab = useAppStore((s) => s.openTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const closeTab = useAppStore((s) => s.closeTab);
  const createFile = useAppStore((s) => s.createFile);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  const openEditorTabs = tabs.map(t => ({
    id: t.id,
    name: t.name,
    path: t.path,
    isDirty: t.isDirty,
  }));

  return (
    <div className="flex flex-col h-full">
      {/* Section Header */}
      <div
        className="flex items-center justify-between shrink-0"
        style={{ height: 35, padding: '0 12px 0 20px' }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Explorer
        </span>
        <div className="flex items-center gap-1">
          <button
            className="explorer-action-btn"
            title="New File"
            onClick={() => setIsCreatingFile(true)}
            style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--fg-secondary)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className="codicon codicon-new-file" style={{ fontSize: 14 }} />
          </button>
          <button
            className="explorer-action-btn"
            title="New Folder"
            style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--fg-secondary)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className="codicon codicon-new-folder" style={{ fontSize: 14 }} />
          </button>
          <button
            className="explorer-action-btn"
            title="Refresh"
            style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--fg-secondary)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className="codicon codicon-refresh" style={{ fontSize: 14 }} />
          </button>
          <button
            className="explorer-action-btn"
            title="Collapse All"
            style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--fg-secondary)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
          >
            <span className="codicon codicon-collapse-all" style={{ fontSize: 14 }} />
          </button>
        </div>
      </div>

      {/* Breadcrumb Path */}
      <BreadcrumbPath />

      {/* Open Editors section */}
      <OpenEditors
        tabs={openEditorTabs}
        activeTabId={activeTabId}
        onSelectTab={setActiveTab}
        onCloseTab={closeTab}
      />

      {/* New file input */}
      {isCreatingFile && (
        <div style={{ padding: '4px 12px 4px 28px' }}>
          <input
            placeholder="Type filename..."
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newFileName.trim()) {
                createFile('/workspace/src', newFileName.trim());
                setNewFileName('');
                setIsCreatingFile(false);
              }
              if (e.key === 'Escape') {
                setIsCreatingFile(false);
                setNewFileName('');
              }
            }}
            onBlur={() => {
              if (newFileName.trim()) {
                createFile('/workspace/src', newFileName.trim());
              }
              setNewFileName('');
              setIsCreatingFile(false);
            }}
            autoFocus
            style={{
              width: '100%', background: 'var(--bg-primary)', border: '1px solid var(--accent-blue)',
              color: 'var(--fg-primary)', fontSize: 13, padding: '2px 6px', outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>
      )}

      {/* File Tree */}
      <div className="flex-1 overflow-auto">
        {files.map((node) => (
          <DraggableFileTreeNode
            key={node.id}
            node={node}
            depth={0}
            onToggle={() => {}}
            onOpen={openTab}
          />
        ))}
      </div>
    </div>
  );
}

/* ─── Run/Debug View ─── */
function RunDebugView() {
  const [launchConfig, setLaunchConfig] = useState('No Configuration');
  const [variablesExpanded, setVariablesExpanded] = useState(true);
  const [watchExpanded, setWatchExpanded] = useState(true);
  const [callStackExpanded, setCallStackExpanded] = useState(true);
  const [breakpointsExpanded, setBreakpointsExpanded] = useState(true);
  const [isDebugging, setIsDebugging] = useState(false);
  const showToast = useAppStore((s) => s.showToast);

  const configs = [
    'No Configuration',
    'Launch Chrome against localhost',
    'Node.js: Launch Program',
    'Node.js: Attach',
  ];

  const handleStart = () => {
    if (launchConfig === 'No Configuration') {
      showToast('Please select a launch configuration');
      return;
    }
    setIsDebugging(true);
    showToast(`Started debugging: ${launchConfig}`);
  };

  const handleStop = () => {
    setIsDebugging(false);
    showToast('Debug session stopped');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0" style={{ height: 35, padding: '0 12px 0 20px' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Run and Debug
        </span>
      </div>

      <div className="flex-1 overflow-auto" style={{ padding: '0 12px 8px' }}>
        {/* Debug Toolbar */}
        <div className="flex items-center" style={{ gap: 4, padding: '8px 0', marginBottom: 8 }}>
          {!isDebugging ? (
            <button
              onClick={handleStart}
              className="flex items-center justify-center"
              title="Start Debugging (F5)"
              style={{
                width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                color: '#89D185', cursor: 'pointer', borderRadius: 3,
              }}
            >
              <span className="codicon codicon-play" style={{ fontSize: 14 }} />
            </button>
          ) : (
            <>
              <button
                className="flex items-center justify-center"
                title="Continue (F5)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: '#89D185', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-continue" style={{ fontSize: 14 }} />
              </button>
              <button
                className="flex items-center justify-center"
                title="Step Over (F10)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: 'var(--fg-primary)', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-step-over" style={{ fontSize: 14 }} />
              </button>
              <button
                className="flex items-center justify-center"
                title="Step Into (F11)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: 'var(--fg-primary)', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-step-into" style={{ fontSize: 14 }} />
              </button>
              <button
                className="flex items-center justify-center"
                title="Step Out (Shift+F11)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: 'var(--fg-primary)', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-step-out" style={{ fontSize: 14 }} />
              </button>
              <button
                className="flex items-center justify-center"
                title="Restart (Ctrl+Shift+F5)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: 'var(--fg-primary)', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-restart" style={{ fontSize: 14 }} />
              </button>
              <button
                onClick={handleStop}
                className="flex items-center justify-center"
                title="Stop (Shift+F5)"
                style={{
                  width: 28, height: 28, background: 'var(--bg-tertiary)', border: 'none',
                  color: '#F14C4C', cursor: 'pointer', borderRadius: 3,
                }}
              >
                <span className="codicon codicon-debug-stop" style={{ fontSize: 14 }} />
              </button>
            </>
          )}
        </div>

        {/* Launch Configuration */}
        <div style={{ marginBottom: 12 }}>
          <select
            value={launchConfig}
            onChange={(e) => setLaunchConfig(e.target.value)}
            style={{
              width: '100%', height: 26, background: 'var(--bg-primary)', border: '1px solid var(--border)',
              color: 'var(--fg-primary)', fontSize: 12, padding: '0 6px', outline: 'none', fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {configs.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {isDebugging && (
          <div style={{ marginBottom: 8, padding: '4px 8px', background: 'rgba(204,102,51,0.15)', borderRadius: 3 }}>
            <span style={{ fontSize: 11, color: '#CC6633' }}>
              <span className="codicon codicon-debug-alt" style={{ fontSize: 10, marginRight: 4 }} />
              Debugging: {launchConfig}
            </span>
          </div>
        )}

        {/* Variables Section */}
        <div style={{ marginBottom: 4 }}>
          <div
            className="flex items-center"
            style={{ height: 22, paddingLeft: 0, cursor: 'pointer', gap: 4 }}
            onClick={() => setVariablesExpanded(!variablesExpanded)}
          >
            <span className={`codicon ${variablesExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Variables
            </span>
          </div>
          {variablesExpanded && (
            <div style={{ paddingLeft: 16 }}>
              {isDebugging ? (
                <>
                  <div style={{ height: 20, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="codicon codicon-chevron-right" style={{ fontSize: 10, color: 'var(--fg-secondary)' }} />
                    <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Local</span>
                  </div>
                  <div style={{ paddingLeft: 16 }}>
                    <div className="flex items-center" style={{ height: 20, gap: 6 }}>
                      <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>count</span>
                      <span style={{ fontSize: 11, color: '#B5CEA8' }}>number</span>
                      <span style={{ fontSize: 11, color: 'var(--fg-primary)' }}>0</span>
                    </div>
                    <div className="flex items-center" style={{ height: 20, gap: 6 }}>
                      <span style={{ fontSize: 11, color: 'var(--fg-secondary)' }}>title</span>
                      <span style={{ fontSize: 11, color: '#CE9178' }}>string</span>
                      <span style={{ fontSize: 11, color: 'var(--fg-primary)' }}>&quot;VS Code Web Clone&quot;</span>
                    </div>
                  </div>
                  <div style={{ height: 20, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="codicon codicon-chevron-right" style={{ fontSize: 10, color: 'var(--fg-secondary)' }} />
                    <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Global</span>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 12, color: 'var(--fg-muted)', padding: '4px 0' }}>
                  Not available when not debugging
                </div>
              )}
            </div>
          )}
        </div>

        {/* Watch Section */}
        <div style={{ marginBottom: 4 }}>
          <div
            className="flex items-center justify-between"
            style={{ height: 22, paddingLeft: 0, paddingRight: 8, cursor: 'pointer' }}
            onClick={() => setWatchExpanded(!watchExpanded)}
          >
            <div className="flex items-center" style={{ gap: 4 }}>
              <span className={`codicon ${watchExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Watch
              </span>
            </div>
            <button
              className="codicon codicon-add"
              style={{ fontSize: 12, color: 'var(--fg-secondary)', background: 'transparent', border: 'none', cursor: 'pointer' }}
              onClick={(e) => { e.stopPropagation(); showToast('Add watch expression - not implemented'); }}
            />
          </div>
          {watchExpanded && (
            <div style={{ paddingLeft: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--fg-muted)', padding: '4px 0' }}>
                Not available when not debugging
              </div>
            </div>
          )}
        </div>

        {/* Call Stack Section */}
        <div style={{ marginBottom: 4 }}>
          <div
            className="flex items-center"
            style={{ height: 22, paddingLeft: 0, cursor: 'pointer', gap: 4 }}
            onClick={() => setCallStackExpanded(!callStackExpanded)}
          >
            <span className={`codicon ${callStackExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Call Stack
            </span>
          </div>
          {callStackExpanded && (
            <div style={{ paddingLeft: 16 }}>
              {isDebugging ? (
                <>
                  <div className="flex items-center" style={{ height: 20, cursor: 'pointer', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--fg-primary)' }}>App</span>
                    <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>src/App.tsx:15</span>
                  </div>
                  <div className="flex items-center" style={{ height: 20, cursor: 'pointer', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--fg-primary)' }}>render</span>
                    <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>src/main.tsx:8</span>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 12, color: 'var(--fg-muted)', padding: '4px 0' }}>
                  Not available when not debugging
                </div>
              )}
            </div>
          )}
        </div>

        {/* Breakpoints Section */}
        <div>
          <div
            className="flex items-center"
            style={{ height: 22, paddingLeft: 0, cursor: 'pointer', gap: 4 }}
            onClick={() => setBreakpointsExpanded(!breakpointsExpanded)}
          >
            <span className={`codicon ${breakpointsExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`} style={{ fontSize: 12, color: 'var(--fg-secondary)' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Breakpoints
            </span>
          </div>
          {breakpointsExpanded && (
            <div style={{ paddingLeft: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--fg-muted)', padding: '4px 0' }}>
                No breakpoints set
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── AI Agent View ─── */
function AIAgentView() {
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const activeTab = tabs.find((t) => t.id === activeTabId);
  const currentFile = activeTab?.name || null;
  return <AIAgentPanel currentFile={currentFile} />;
}

/* ─── Sidebar Component ─── */
export default function Sidebar() {
  const activeView = useAppStore((s) => s.activeView);
  const sidebarWidth = useAppStore((s) => s.sidebarWidth);
  const setSidebarWidth = useAppStore((s) => s.setSidebarWidth);
  const isResizing = useRef(false);

  const handleMouseDown = useCallback(() => {
    isResizing.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!isResizing.current) return;
      setSidebarWidth(e.clientX - 48);
    }
    function handleMouseUp() {
      isResizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [setSidebarWidth]);

  const renderView = () => {
    switch (activeView) {
      case 'explorer': return <ExplorerView />;
      case 'search': return <SearchPanel />;
      case 'scm': return <SCMPanel />;
      case 'run': return <RunDebugView />;
      case 'extensions': return <ExtensionsPanel />;
      case 'ai-agent': return <AIAgentView />;
      default: return <ExplorerView />;
    }
  };

  return (
    <>
      <div
        className="shrink-0 flex flex-col overflow-hidden"
        style={{
          width: sidebarWidth,
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {renderView()}
      </div>
      {/* Resize handle */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          width: 4,
          cursor: 'col-resize',
          flexShrink: 0,
          zIndex: 10,
        }}
      />
      {/* AI Agent overlay panel */}
      <AIPanel />
    </>
  );
}
