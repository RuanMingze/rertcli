import React, { useState, useEffect, useRef } from 'react';
import { Box, Text } from 'ink';
import { useInput } from 'ink';

interface RenameDialogProps {
  initialTitle: string;
  onConfirm: (newTitle: string) => void;
  onCancel: () => void;
}

export const RenameDialog: React.FC<RenameDialogProps> = ({
  initialTitle,
  onConfirm,
  onCancel
}) => {
  const [title, setTitle] = useState(initialTitle);
  const inputRef = useRef(title);

  useEffect(() => {
    inputRef.current = title;
  }, [title]);

  useInput((input, key) => {
    if (key.return) {
      if (title.trim()) {
        onConfirm(title.trim());
      }
    } else if (key.backspace || key.delete) {
      setTitle(title.slice(0, -1));
    } else if (input && !key.ctrl && !key.meta) {
      setTitle(title + input);
    } else if (key.escape || input === 'q' || input === 'Q') {
      onCancel();
    }
  });

  return (
    <Box
      borderStyle="round"
      borderColor="#f97316"
      padding={1}
      flexDirection="column"
      width={50}
    >
      <Box marginBottom={1}>
        <Text color="#f97316" bold>重命名对话</Text>
      </Box>
      
      <Box marginBottom={1}>
        <Text color="#6e7681">输入新的对话名称:</Text>
      </Box>
      
      <Box borderStyle="round" borderColor="#6e7681" paddingX={1} marginBottom={1}>
        <Text color="white">{title || ''}</Text>
      </Box>
      
      <Box>
        <Text color="#6e7681">[Enter] 确认 | [Q/Esc] 取消</Text>
      </Box>
    </Box>
  );
};
