import { useAppStore } from '@/store/useAppStore';

export default function TitleBar() {
  const theme = useAppStore((s) => s.theme);
  const isDark = theme === 'vs-dark' || theme === 'solarized-dark' || theme === 'monokai';

  return (
    <div
      className="flex items-center justify-between select-none"
      style={{
        height: 30,
        background: isDark ? '#333333' : '#2C2C2C',
        borderBottom: '1px solid var(--border)',
      }}
    >
      {/* Traffic light buttons - macOS style */}
      <div className="flex items-center gap-2" style={{ paddingLeft: 12 }}>
        <span
          className="inline-block rounded-full"
          style={{ width: 12, height: 12, background: '#FF5F56' }}
        />
        <span
          className="inline-block rounded-full"
          style={{ width: 12, height: 12, background: '#FFBD2E' }}
        />
        <span
          className="inline-block rounded-full"
          style={{ width: 12, height: 12, background: '#27C93F' }}
        />
      </div>

      {/* Center title */}
      <div className="flex items-center gap-2" style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
        <span className="codicon codicon-file-code" style={{ color: '#858585', fontSize: 14 }} />
        <span style={{ fontSize: 13, color: '#CCCCCC', fontWeight: 400 }}>vscode-web-clone</span>
      </div>

      {/* Spacer for balance */}
      <div style={{ width: 60 }} />
    </div>
  );
}
