import React from 'react';
import { Text, Box } from 'ink';

interface AIMessageProps {
  content: string;
}

const filterCommand = (text: string): string => {
  return text.replace(/\/term:\s*rertai\.\w+\/[^\s]*/g, '').trim();
};

export const AIMessage: React.FC<AIMessageProps> = React.memo(({ content }) => {
  const filteredContent = filterCommand(content);
  
  if (!filteredContent) {
    return null;
  }
  
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text color="white">
        {filteredContent}
      </Text>
    </Box>
  );
});
