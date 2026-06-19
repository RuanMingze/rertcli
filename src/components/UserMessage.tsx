import React from 'react';
import { Text, Box, Newline } from 'ink';

interface UserMessageProps {
  content: string;
}

export const UserMessage: React.FC<UserMessageProps> = ({ content }) => {
  return (
    <Box flexDirection="column" marginBottom={1} flexGrow={0}>
      <Text color="#6e7681" bold>你:</Text>
      <Text color="white">{content}</Text>
    </Box>
  );
};
