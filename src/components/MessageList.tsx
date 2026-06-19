import React from 'react';
import { Box, Text } from 'ink';
import { useStore } from '../store/useStore.js';
import { UserMessage } from './UserMessage.js';
import { AIMessage } from './AIMessage.js';
import { LoadingIndicator } from './LoadingIndicator.js';

export const MessageList: React.FC = () => {
  const { sessions, currentSessionId, isLoading } = useStore();
  
  const currentSession = sessions.find(s => s.id === currentSessionId);

  if (!currentSession) {
    return (
      <Box flexDirection="column" flexGrow={1}>
        <Box marginBottom={1}>
          <Text color="white">暂无对话</Text>
        </Box>
      </Box>
    );
  }

  if (currentSession.messages.length === 0 && !isLoading) {
    return (
      <Box flexDirection="column" flexGrow={1}>
        <Box marginBottom={1}>
          <Text color="#6e7681">输入消息开始对话...</Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" flexGrow={1}>
      {currentSession.messages.map((message) => {
        if (message.role === 'user') {
          return <UserMessage key={message.id} content={message.content} />;
        } else {
          return <AIMessage key={message.id} content={message.content} />;
        }
      })}
      {isLoading && <LoadingIndicator />}
    </Box>
  );
};
