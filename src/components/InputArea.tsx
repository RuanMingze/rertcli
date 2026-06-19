import React from 'react';
import { Box, Text } from 'ink';
import { useStore } from '../store/useStore.js';

interface InputAreaProps {
  config?: any; // 可选
}

export const InputArea: React.FC<InputAreaProps> = () => {
  const { inputText, isLoading, sidebarCollapsed } = useStore();

  return (
    <Box borderStyle="round" borderColor="#6e7681" paddingX={1} marginTop={1}>
      <Text color={isLoading ? "#6e7681" : "white"}>
        {isLoading ? '... 思考中...' : `> ${inputText}`}
        {sidebarCollapsed && !isLoading && (
          <Text color="#6e7681"> [按 S 显示侧边栏]</Text>
        )}
      </Text>
    </Box>
  );
};
