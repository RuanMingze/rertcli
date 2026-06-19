import React, { useEffect } from 'react';
import { Box, Text } from 'ink';
import { MainLayout } from './components/MainLayout.js';
import { useStore } from './store/useStore.js';
import { ConfigManager } from './utils/config.js';
import { StorageManager } from './utils/storage.js';

interface AppProps {
  config: ConfigManager;
}

const App: React.FC<AppProps> = ({ config }) => {
  const { createNewSession, sessions, setSessions, currentSessionId, setCurrentSession } = useStore();
  const storageManager = new StorageManager(config.getDialoguePath());

  useEffect(() => {
    const loadedSessions = storageManager.loadSessions();
    if (loadedSessions.length > 0) {
      setSessions(loadedSessions);
      // 设置当前会话为第一个会话
      setCurrentSession(loadedSessions[0].id);
    } else {
      createNewSession();
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
      storageManager.saveSessions(sessions);
    }
  }, [sessions]);

  return (
    <Box flexDirection="column">
      <MainLayout config={config} />
    </Box>
  );
};

export default App;
