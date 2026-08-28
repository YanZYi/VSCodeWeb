import { useAppStore } from '@/store/useAppStore';
import type { ActivityView } from '@/types';

interface ActivityItem {
  id: ActivityView;
  icon: string;
  label: string;
  badge?: number;
}

const topItems: ActivityItem[] = [
  { id: 'explorer', icon: 'codicon-files', label: 'Explorer' },
  { id: 'search', icon: 'codicon-search', label: 'Search' },
  { id: 'scm', icon: 'codicon-source-control', label: 'Source Control', badge: 0 },
  { id: 'run', icon: 'codicon-debug-alt', label: 'Run and Debug' },
  { id: 'extensions', icon: 'codicon-extensions', label: 'Extensions', badge: 0 },
];

const aiAgentItem: ActivityItem = { id: 'ai-agent' as ActivityView, icon: 'codicon-copilot', label: 'AI Agent' };

export default function ActivityBar() {
  const activeView = useAppStore((s) => s.activeView);
  const sidebarVisible = useAppStore((s) => s.sidebarVisible);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const showToast = useAppStore((s) => s.showToast);
  const problems = useAppStore((s) => s.problems);

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  const handleClick = (id: ActivityView) => {
    if (activeView === id && sidebarVisible) {
      toggleSidebar();
    } else {
      setActiveView(id);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-between shrink-0"
      style={{
        width: 48,
        background: 'var(--activity-bar-bg)',
        borderRight: '1px solid var(--border)',
      }}
    >
      <div className="flex flex-col items-center">
        {topItems.map((item) => {
          const isActive = activeView === item.id && sidebarVisible;
          return (
            <button
              key={item.id}
              className="activity-bar-item relative flex items-center justify-center"
              title={item.label}
              onClick={() => handleClick(item.id)}
              style={{
                width: 48,
                height: 48,
                background: isActive ? 'transparent' : 'transparent',
                borderLeft: isActive ? '2px solid var(--accent-blue)' : '2px solid transparent',
                color: isActive ? 'var(--fg-primary)' : 'var(--fg-secondary)',
                cursor: 'pointer',
                border: 'none',
                borderLeftWidth: 2,
                borderLeftStyle: 'solid',
                borderLeftColor: isActive ? 'var(--accent-blue)' : 'transparent',
                transition: 'background 80ms, border-color 80ms, color 80ms',
                position: 'relative',
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = 'var(--bg-tertiary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <span
                className={`codicon ${item.icon}`}
                style={{ fontSize: 24 }}
              />
              {item.id === 'scm' && (errorCount > 0 || warningCount > 0) && (
                <span
                  className="absolute flex items-center justify-center text-white font-bold"
                  style={{
                    top: 6,
                    right: 4,
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    fontSize: 9,
                    background: '#F14C4C',
                  }}
                >
                  {errorCount + warningCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center">
        {/* AI Agent */}
        <button
          className="flex items-center justify-center"
          title={aiAgentItem.label}
          onClick={() => handleClick(aiAgentItem.id)}
          style={{
            width: 48,
            height: 48,
            background: activeView === 'ai-agent' && sidebarVisible ? 'transparent' : 'transparent',
            border: 'none',
            color: activeView === 'ai-agent' && sidebarVisible ? 'var(--fg-primary)' : 'var(--fg-secondary)',
            cursor: 'pointer',
            borderLeft: activeView === 'ai-agent' && sidebarVisible ? '2px solid var(--accent-blue)' : '2px solid transparent',
            transition: 'background 80ms, border-color 80ms, color 80ms',
            position: 'relative',
          }}
          onMouseEnter={(e) => {
            if (!(activeView === 'ai-agent' && sidebarVisible)) e.currentTarget.style.background = 'var(--bg-tertiary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <span className={`codicon ${aiAgentItem.icon}`} style={{ fontSize: 24 }} />
        </button>

        {/* Account */}
        <button
          className="flex items-center justify-center"
          title="Account"
          onClick={() => showToast('Account settings')}
          style={{
            width: 48,
            height: 48,
            background: 'transparent',
            border: 'none',
            color: 'var(--fg-secondary)',
            cursor: 'pointer',
            borderLeft: '2px solid transparent',
            transition: 'background 80ms, color 80ms',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-tertiary)';
            e.currentTarget.style.color = 'var(--fg-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--fg-secondary)';
          }}
        >
          <span className="codicon codicon-account" style={{ fontSize: 24 }} />
        </button>

        {/* Settings */}
        <button
          className="flex items-center justify-center"
          title="Settings"
          onClick={() => showToast('Settings - Coming soon')}
          style={{
            width: 48,
            height: 48,
            background: 'transparent',
            border: 'none',
            color: 'var(--fg-secondary)',
            cursor: 'pointer',
            borderLeft: '2px solid transparent',
            transition: 'background 80ms, color 80ms',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-tertiary)';
            e.currentTarget.style.color = 'var(--fg-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--fg-secondary)';
          }}
        >
          <span className="codicon codicon-gear" style={{ fontSize: 24 }} />
        </button>
      </div>
    </div>
  );
}
