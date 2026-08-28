import { Routes, Route } from 'react-router';
import { useEffect } from 'react';
import TitleBar from '@/components/TitleBar';
import MenuBar from '@/components/MenuBar';
import ActivityBar from '@/components/ActivityBar';
import Sidebar from '@/components/Sidebar';
import EditorArea from '@/components/EditorArea';
import Panel from '@/components/Panel';
import StatusBar from '@/components/StatusBar';
import CommandPalette from '@/components/CommandPalette';
import Toast from '@/components/Toast';
import useKeyboardShortcuts from '@/hooks/useKeyboardShortcuts';
import { useAppStore } from '@/store/useAppStore';
import { applyTheme } from '@/lib/themes';

function Workspace() {
  const sidebarVisible = useAppStore((s) => s.sidebarVisible);
  const panelVisible = useAppStore((s) => s.panelVisible);
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useKeyboardShortcuts();

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <TitleBar />
      <MenuBar />
      <div className="flex-1 flex overflow-hidden">
        <ActivityBar />
        {sidebarVisible && <Sidebar />}
        <div className="flex-1 flex flex-col min-w-0">
          <EditorArea />
          {panelVisible && <Panel />}
        </div>
      </div>
      <StatusBar />
      <CommandPalette />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Workspace />} />
    </Routes>
  );
}
