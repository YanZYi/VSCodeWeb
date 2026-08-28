import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import AIAgentPanel from './AIAgentPanel';

export default function AIPanel() {
  const activeView = useAppStore((s) => s.activeView);
  const sidebarVisible = useAppStore((s) => s.sidebarVisible);
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const activeTab = tabs.find((t) => t.id === activeTabId);
  const currentFile = activeTab?.name || null;

  const isVisible = activeView === 'ai-agent' && sidebarVisible;
  const [slideIn, setSlideIn] = useState(false);
  const prevVisible = useRef(false);

  useEffect(() => {
    if (isVisible && !prevVisible.current) {
      // Opening
      requestAnimationFrame(() => setSlideIn(true));
    } else if (!isVisible && prevVisible.current) {
      // Closing
      setSlideIn(false);
    }
    prevVisible.current = isVisible;
  }, [isVisible]);

  if (!isVisible && !prevVisible.current) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 60, // Below title bar + menu bar
        right: slideIn ? 0 : -380,
        width: 380,
        height: 'calc(100% - 60px - 22px)',
        background: 'var(--bg-secondary)',
        borderLeft: '1px solid var(--border)',
        zIndex: 50,
        transition: 'right 150ms ease-out',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: slideIn ? '-2px 0 12px rgba(0,0,0,0.24)' : 'none',
      }}
    >
      <AIAgentPanel currentFile={currentFile} />
    </div>
  );
}
