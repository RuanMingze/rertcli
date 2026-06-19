import React from 'react';
import { Box } from 'ink';
import { MessageList } from './MessageList.js';
import { InputArea } from './InputArea.js';

interface ChatAreaProps {
  config?: any;
}

export const ChatArea: React.FC<ChatAreaProps> = () => {
  return (
    <Box flexDirection="column" flexGrow={1}>
      <MessageList />
      <InputArea />
    </Box>
  );
};
