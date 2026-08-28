import { useAppStore } from '@/store/useAppStore';

export default function Toast() {
  const toast = useAppStore((s) => s.toast);

  if (!toast || !toast.visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 38,
        right: 16,
        background: 'var(--bg-tertiary)',
        borderLeft: '3px solid var(--accent-blue)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.36)',
        padding: '12px 16px',
        maxWidth: 400,
        zIndex: 300,
        fontSize: 13,
        color: 'var(--fg-primary)',
        animation: 'toastIn 200ms ease-out',
      }}
    >
      {toast.message}
    </div>
  );
}
