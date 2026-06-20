import React from 'react';
import { Box, Text } from 'ink';
import { useInput } from 'ink';

interface ConfirmDialogProps {
  title: string;
  message: string;
  commandType: string;
  onConfirm: () => void;
  onConfirmAuto: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  commandType,
  onConfirm,
  onConfirmAuto,
  onCancel
}) => {
  useInput((input, key) => {
    if (input === 'y' || input === 'Y') {
      onConfirm();
    } else if (input === 'a' || input === 'A') {
      onConfirmAuto();
    } else if (input === 'n' || input === 'N' || key.escape) {
      onCancel();
    }
  });

  return (
    <Box flexDirection="column" height="100%">
      <Box flexGrow={1} justifyContent="center" alignItems="center">
        <Box flexDirection="column" borderStyle="round" borderColor="#f97316" paddingX={2} paddingY={2}>
          <Text color="#f97316" bold>
            {title}
          </Text>
          <Box marginTop={1}>
            <Text color="white">
              {message}
            </Text>
          </Box>
          <Box marginTop={1}>
            <Text color="#6e7681">
              命令类型: {commandType}
            </Text>
          </Box>
          <Box marginTop={2} flexDirection="row" gap={3} flexWrap="wrap">
            <Text color="#22c55e" bold>
              [Y] 确认执行
            </Text>
            <Text color="#3b82f6" bold>
              [A] 确认并下次自动执行
            </Text>
            <Text color="#ef4444" bold>
              [N] 取消
            </Text>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
