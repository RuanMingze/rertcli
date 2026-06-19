import React, { useState } from 'react';
import { Box, Text } from 'ink';
import { useInput } from 'ink';
import { useStore } from '../store/useStore.js';

interface SessionSettingsProps {
  onClose: () => void;
  onDelete: () => void;
  onRename: () => void;
  onTogglePin: () => void;
}

export const SessionSettings: React.FC<SessionSettingsProps> = ({
  onClose,
  onDelete,
  onRename,
  onTogglePin
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { sessions, currentSessionId } = useStore();
  const currentSession = sessions.find(s => s.id === currentSessionId);
  
  const menuItems = [
    { label: '重命名对话', action: onRename },
    { label: '删除对话', action: onDelete },
    { label: currentSession?.isPinned ? '取消置顶' : '置顶对话', action: onTogglePin },
    { label: '返回', action: onClose }
  ];

  useInput((input, key) => {
    if (key.upArrow || input === 'w' || input === 'W') {
      setSelectedIndex(prev => (prev - 1 + menuItems.length) % menuItems.length);
    } else if (key.downArrow || input === 's' || input === 'S') {
      setSelectedIndex(prev => (prev + 1) % menuItems.length);
    } else if (key.return || input === 'o' || input === 'O' || input === ' ') {
      menuItems[selectedIndex].action();
    } else if (input === 'q' || input === 'Q' || key.escape) {
      onClose();
    }
  });

  return (
    <Box
      borderStyle="round"
      borderColor="#f97316"
      padding={1}
      flexDirection="column"
      width={40}
    >
      <Box marginBottom={1}>
        <Text color="#f97316" bold>对话设置</Text>
      </Box>
      
      <Box marginBottom={1}>
        <Text color="white">当前对话: {currentSession?.title || '未命名'}</Text>
      </Box>
      
      {menuItems.map((item, index) => (
        <Box key={index} marginBottom={1}>
          {index === selectedIndex ? (
            <Text color="#f97316">
              {'> '}{item.label}
            </Text>
          ) : (
            <Text color="white">
              {'  '}{item.label}
            </Text>
          )}
        </Box>
      ))}
      
      <Box marginTop={1} borderTop>
        <Text color="#6e7681">
          [↑↓/WS] 选择 | [Enter/O/空格] 确认 | [Q/Esc] 返回
        </Text>
      </Box>
    </Box>
  );
};
