import React from 'react';
import { Box, Text } from 'ink';
import { useStore } from '../store/useStore.js';

export const Sidebar: React.FC = () => {
  const { sessions, currentSessionId } = useStore();

  const sortedSessions = [...sessions].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <Box width={25} flexDirection="column" marginRight={2} paddingRight={2} borderRight>
      <Box marginBottom={1}>
        <Text color="#f97316" bold>
          RertCLI
        </Text>
      </Box>
      
      <Box marginBottom={1}>
        <Text color="#6e7681">
          [A] 新建对话
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="#6e7681">
          [M] 对话设置
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="#6e7681">
          [C] 应用设置
        </Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="#6e7681">
          [S] 隐藏侧边栏
        </Text>
      </Box>

      {sortedSessions.map((session, index) => (
        <Box key={session.id} marginBottom={1}>
          <Text 
            color={session.id === currentSessionId ? '#f97316' : 'white'}
          >
            [{index + 1}] {session.isPinned ? '📌 ' : ''}{session.title}{session.id === currentSessionId ? ' ◀' : ''}
          </Text>
        </Box>
      ))}
    </Box>
  );
};
