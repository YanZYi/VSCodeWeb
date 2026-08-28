import { useState, useRef, useCallback, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import type { FileNode } from '@/types';

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: 'codicon-file-code', ts: 'codicon-file-code', jsx: 'codicon-file-code', js: 'codicon-file-code',
    html: 'codicon-file-html', css: 'codicon-file-css', json: 'codicon-file-json', md: 'codicon-file-text',
    py: 'codicon-file-code', go: 'codicon-file-code', rs: 'codicon-file-code', java: 'codicon-file-code',
    cpp: 'codicon-file-code', c: 'codicon-file-code', yaml: 'codicon-file-text', yml: 'codicon-file-text',
    sql: 'codicon-file-code', sh: 'codicon-file-code', dockerfile: 'codicon-file-code',
  };
  return map[ext] || 'codicon-file';
}

function getFileIconColor(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    tsx: '#3178C6', ts: '#3178C6', jsx: '#F7DF1E', js: '#F7DF1E',
    html: '#E34C26', css: '#563D7C', json: '#858585', md: '#083FA1',
    py: '#3776AB', go: '#00ADD8', rs: '#DEA584', java: '#B07219', cpp: '#5584A4',
  };
  return map[ext] || '#858585';
}

/* ─── BreadcrumbPath ─── */
export function BreadcrumbPath() {
  const files = useAppStore((s) => s.files);
  const openTab = useAppStore((s) => s.openTab);

  // Build breadcrumb from expanded folder structure
  const breadcrumbs = useRef<{ name: string; path: string }[]>([]);

  const collectExpanded = (nodes: FileNode[], path: { name: string; path: string }[] = [{ name: 'workspace', path: '/workspace' }]) => {
    for (const node of nodes) {
      if (node.type === 'directory' && node.isExpanded && node.children) {
        const current = [...path, { name: node.name, path: node.path }];
        breadcrumbs.current = current;
        collectExpanded(node.children, current);
      }
    }
  };

  breadcrumbs.current = [{ name: 'workspace', path: '/workspace' }];
  collectExpanded(files);

  const segments = breadcrumbs.current;

  return (
    <div
      className="flex items-center"
      style={{
        height: 22, padding: '0 12px', borderBottom: '1px solid var(--border)',
        overflow: 'hidden', gap: 2,
      }}
    >
      {segments.map((seg, idx) => (
        <div key={seg.path} className="flex items-center" style={{ gap: 2 }}>
          {idx > 0 && (
            <span style={{ fontSize: 10, color: 'var(--fg-muted)', padding: '0 2px' }}>&rsaquo;</span>
          )}
          <button
            onClick={() => openTab(seg.path)}
            style={{
              fontSize: 11, color: idx === segments.length - 1 ? 'var(--fg-primary)' : 'var(--fg-secondary)',
              background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              padding: '1px 3px', borderRadius: 2,
              transition: 'background 80ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight-hover)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            {seg.name}
          </button>
        </div>
      ))}
    </div>
  );
}

/* ─── OpenEditors ─── */
export function OpenEditors({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
}: {
  tabs: Array<{ id: string; name: string; path: string; isDirty: boolean }>;
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);

  if (tabs.length === 0) return null;

  return (
    <div className="shrink-0">
      {/* Section header */}
      <div
        className="flex items-center"
        style={{ height: 22, paddingLeft: 8, paddingRight: 8, cursor: 'pointer', gap: 4 }}
        onClick={() => setExpanded(!expanded)}
      >
        <span
          className={`codicon ${expanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`}
          style={{ fontSize: 12, color: 'var(--fg-secondary)' }}
        />
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Open Editors
        </span>
        <span style={{
          fontSize: 10, color: 'var(--fg-secondary)', background: 'var(--bg-quaternary)',
          padding: '0 4px', borderRadius: 8, minWidth: 16, textAlign: 'center',
        }}>
          {tabs.length}
        </span>
      </div>

      {expanded && tabs.map((tab) => (
        <div
          key={tab.id}
          className="flex items-center"
          style={{
            height: 22, paddingLeft: 24, paddingRight: 8, cursor: 'pointer',
            background: tab.id === activeTabId ? 'var(--highlight-active)' : 'transparent',
            transition: 'background 80ms', gap: 4,
          }}
          onClick={() => onSelectTab(tab.id)}
          onMouseEnter={(e) => {
            if (tab.id !== activeTabId) e.currentTarget.style.background = 'var(--highlight-hover)';
            setHoveredTabId(tab.id);
          }}
          onMouseLeave={(e) => {
            if (tab.id !== activeTabId) e.currentTarget.style.background = 'transparent';
            setHoveredTabId(null);
          }}
        >
          {tab.isDirty && (
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFFFFF', marginRight: 2, flexShrink: 0 }} />
          )}
          <span className={`codicon ${getFileIcon(tab.name)}`} style={{ fontSize: 14, color: getFileIconColor(tab.name), flexShrink: 0 }} />
          <span style={{
            fontSize: 12, color: 'var(--fg-primary)', flex: 1,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {tab.name}
          </span>
          <span style={{
            fontSize: 10, color: 'var(--fg-muted)', overflow: 'hidden',
            textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 80, marginLeft: 4,
          }}>
            {tab.path.split('/').slice(0, -1).join('/')}
          </span>
          {hoveredTabId === tab.id && (
            <button
              className="codicon codicon-close"
              style={{
                fontSize: 12, color: 'var(--fg-secondary)', background: 'transparent',
                border: 'none', cursor: 'pointer', padding: 2, marginLeft: 4, flexShrink: 0,
              }}
              onClick={(e) => { e.stopPropagation(); onCloseTab(tab.id); }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-primary)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--fg-secondary)'; }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── ContextMenu (enhanced) ─── */
interface MenuItem {
  label: string;
  action?: () => void;
  separator?: boolean;
  danger?: boolean;
}

export function ContextMenu({
  x,
  y,
  items,
  onClose,
}: {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    setTimeout(() => {
      document.addEventListener('mousedown', handleClick);
      document.addEventListener('keydown', handleEsc);
    }, 0);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  // Clamp position to viewport
  const styleX = Math.min(x, window.innerWidth - 180);
  const styleY = Math.min(y, window.innerHeight - 250);

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed', left: styleX, top: styleY, minWidth: 180,
        background: 'var(--bg-tertiary)', border: '1px solid var(--border)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.36)', zIndex: 100, padding: '4px 0',
      }}
    >
      {items.map((item, idx) =>
        item.separator ? (
          <div key={idx} style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
        ) : (
          <button
            key={idx}
            style={{
              display: 'flex', alignItems: 'center', width: '100%', padding: '4px 16px',
              fontSize: 13, color: item.danger ? 'var(--error)' : 'var(--fg-primary)',
              background: 'transparent', border: 'none', cursor: 'pointer',
              textAlign: 'left', fontFamily: 'inherit',
              transition: 'background 80ms',
            }}
            onClick={() => {
              item.action?.();
              onClose();
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = item.danger ? 'rgba(244,135,113,0.2)' : 'var(--highlight-active)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'transparent';
            }}
          >
            {item.danger && (
              <span className="codicon codicon-trash" style={{ fontSize: 12, marginRight: 8, color: 'var(--error)' }} />
            )}
            {!item.danger && item.label === 'New File' && (
              <span className="codicon codicon-new-file" style={{ fontSize: 12, marginRight: 8, color: 'var(--fg-secondary)' }} />
            )}
            {!item.danger && item.label === 'New Folder' && (
              <span className="codicon codicon-new-folder" style={{ fontSize: 12, marginRight: 8, color: 'var(--fg-secondary)' }} />
            )}
            {!item.danger && item.label === 'Rename' && (
              <span className="codicon codicon-edit" style={{ fontSize: 12, marginRight: 8, color: 'var(--fg-secondary)' }} />
            )}
            {!item.danger && item.label === 'Copy' && (
              <span className="codicon codicon-copy" style={{ fontSize: 12, marginRight: 8, color: 'var(--fg-secondary)' }} />
            )}
            {!item.danger && item.label === 'Paste' && (
              <span className="codicon codicon-clippy" style={{ fontSize: 12, marginRight: 8, color: 'var(--fg-secondary)' }} />
            )}
            {item.label}
          </button>
        )
      )}
    </div>
  );
}

/* ─── NewFileInput ─── */
export function NewFileInput({
  parentPath: _parentPath,
  isFolder,
  onCreate,
  onCancel,
}: {
  parentPath: string;
  isFolder: boolean;
  onCreate: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState('');

  return (
    <div style={{ padding: '2px 12px 2px 28px' }}>
      <input
        placeholder={isFolder ? 'Type folder name...' : 'Type filename...'}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && value.trim()) {
            onCreate(value.trim());
          }
          if (e.key === 'Escape') onCancel();
        }}
        onBlur={() => {
          if (value.trim()) onCreate(value.trim());
          else onCancel();
        }}
        autoFocus
        style={{
          width: '100%', height: 22, background: 'var(--bg-primary)',
          border: '1px solid var(--accent-blue)', color: 'var(--fg-primary)',
          fontSize: 13, padding: '0 6px', outline: 'none', fontFamily: 'inherit',
        }}
      />
    </div>
  );
}

/* ─── DraggableTreeNode ─── */
export function DraggableFileTreeNode({
  node,
  depth,
  onToggle,
  onOpen,
}: {
  node: FileNode;
  depth: number;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(node.name);
  const [showMenu, setShowMenu] = useState(false);
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const renameFile = useAppStore((s) => s.renameFile);
  const deleteFile = useAppStore((s) => s.deleteFile);
  const toggleFolder = useAppStore((s) => s.toggleFolder);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setMenuPos({ x: e.clientX, y: e.clientY });
    setShowMenu(true);
  }, []);

  const handleRename = useCallback(() => {
    if (renameValue.trim() && renameValue !== node.name) {
      renameFile(node.path, renameValue.trim());
    }
    setIsRenaming(false);
  }, [renameValue, node.name, node.path, renameFile]);

  const handleDragStart = useCallback((e: React.DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.setData('text/plain', node.path);
    e.dataTransfer.effectAllowed = 'move';
  }, [node.path]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (node.type === 'directory') {
      setDragOver(true);
      e.dataTransfer.dropEffect = 'move';
    }
  }, [node.type]);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const sourcePath = e.dataTransfer.getData('text/plain');
    if (sourcePath && sourcePath !== node.path && node.type === 'directory') {
      // In a real app, this would move the file
      console.log(`Move ${sourcePath} to ${node.path}`);
    }
  }, [node.path, node.type]);

  if (node.type === 'directory') {
    return (
      <div>
        <div
          className="explorer-tree-item"
          style={{
            paddingLeft: 8 + depth * 8,
            height: 22,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
            userSelect: 'none',
            opacity: isDragging ? 0.5 : 1,
            background: dragOver ? 'var(--highlight-active)' : 'transparent',
            transition: 'background 80ms',
          }}
          onClick={() => toggleFolder(node.path)}
          onContextMenu={handleContextMenu}
          draggable
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <span
            className={`codicon ${node.isExpanded ? 'codicon-chevron-down' : 'codicon-chevron-right'}`}
            style={{ fontSize: 12, color: 'var(--fg-secondary)', width: 12 }}
          />
          <span
            className={`codicon ${node.isExpanded ? 'codicon-folder-opened' : 'codicon-folder'}`}
            style={{ fontSize: 16, color: '#C09553' }}
          />
          {isRenaming ? (
            <input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename();
                if (e.key === 'Escape') { setIsRenaming(false); setRenameValue(node.name); }
              }}
              autoFocus
              style={{
                flex: 1, background: 'var(--bg-primary)', border: '1px solid var(--accent-blue)',
                color: 'var(--fg-primary)', fontSize: 13, padding: '0 4px', outline: 'none', fontFamily: 'inherit',
              }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span style={{ fontSize: 13, color: 'var(--fg-primary)' }}>{node.name}</span>
          )}
        </div>
        {node.isExpanded && node.children && (
          <div>
            {[...node.children]
              .sort((a, b) => {
                if (a.type === b.type) return a.name.localeCompare(b.name);
                return a.type === 'directory' ? -1 : 1;
              })
              .map((child) => (
                <DraggableFileTreeNode
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  onToggle={onToggle}
                  onOpen={onOpen}
                />
              ))}
          </div>
        )}
        {showMenu && (
          <ContextMenu
            x={menuPos.x}
            y={menuPos.y}
            onClose={() => setShowMenu(false)}
            items={[
              { label: 'New File', action: () => setShowMenu(false) },
              { label: 'New Folder', action: () => setShowMenu(false) },
              { label: '', separator: true },
              { label: 'Copy', action: () => setShowMenu(false) },
              { label: 'Paste', action: () => setShowMenu(false) },
              { label: '', separator: true },
              { label: 'Rename', action: () => { setIsRenaming(true); } },
              { label: 'Delete', action: () => { deleteFile(node.path); }, danger: true },
            ]}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        className="explorer-tree-item"
        style={{
          paddingLeft: 8 + depth * 8 + 12,
          height: 22,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          cursor: 'pointer',
          userSelect: 'none',
          opacity: isDragging ? 0.5 : 1,
          transition: 'background 80ms',
        }}
        onClick={() => onOpen(node.path)}
        onContextMenu={handleContextMenu}
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {isRenaming ? (
          <input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename();
              if (e.key === 'Escape') { setIsRenaming(false); setRenameValue(node.name); }
            }}
            autoFocus
            style={{
              flex: 1, background: 'var(--bg-primary)', border: '1px solid var(--accent-blue)',
              color: 'var(--fg-primary)', fontSize: 13, padding: '0 4px', outline: 'none', fontFamily: 'inherit',
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <>
            <span
              className={`codicon ${getFileIcon(node.name)}`}
              style={{ fontSize: 16, color: getFileIconColor(node.name) }}
            />
            <span style={{ fontSize: 13, color: 'var(--fg-primary)' }}>{node.name}</span>
            {node.gitStatus && (
              <span
                style={{
                  fontSize: 10, marginLeft: 4,
                  color: node.gitStatus === 'modified' ? '#E2C08D' :
                    node.gitStatus === 'added' ? '#587C0C' :
                    node.gitStatus === 'deleted' ? '#F14C4C' :
                    node.gitStatus === 'untracked' ? '#007ACC' :
                    'var(--fg-muted)',
                }}
              >
                {node.gitStatus[0].toUpperCase()}
              </span>
            )}
          </>
        )}
      </div>
      {showMenu && (
        <ContextMenu
          x={menuPos.x}
          y={menuPos.y}
          onClose={() => setShowMenu(false)}
          items={[
            { label: 'Copy', action: () => setShowMenu(false) },
            { label: 'Copy Path', action: () => { navigator.clipboard.writeText(node.path); setShowMenu(false); } },
            { label: '', separator: true },
            { label: 'Rename', action: () => { setIsRenaming(true); } },
            { label: 'Delete', action: () => { deleteFile(node.path); }, danger: true },
          ]}
        />
      )}
    </div>
  );
}
