import React, { useState } from 'react';
import { Box, Text } from 'ink';
import { useInput } from 'ink';
import { ConfigManager } from '../utils/config.js';

interface ModelOption {
  value: string;
  label: string;
}

interface ConfigItem {
  key: string;
  label: string;
  value: string;
  type: 'input' | 'password' | 'select' | 'action' | 'toggle';
  options?: ModelOption[];
  action?: () => void;
}

interface AppSettingsProps {
  config: ConfigManager;
  onClose: () => void;
}

export const AppSettings: React.FC<AppSettingsProps> = ({ config, onClose }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [editField, setEditField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const modelOptions: ModelOption[] = [
    { value: '@cf/qwen/qwen3-30b-a3b-fp8', label: 'Qwen3-30B' },
    { value: '@cf/meta/llama-3.1-8b-instruct', label: 'Llama 3.1-8B' },
    { value: '@cf/meta/llama-3.1-70b-instruct', label: 'Llama 3.1-70B' },
    { value: '@cf/mistral/mistral-7b-instruct', label: 'Mistral-7B' },
  ];

  const configItems: ConfigItem[] = [
    { key: 'user-id', label: '账户 ID', value: config.get('user-id'), type: 'input' },
    { key: 'api-token', label: 'API Token', value: config.get('api-token'), type: 'password' },
    { key: 'model', label: 'AI 模型', value: config.get('model'), type: 'select', options: modelOptions },
    { key: 'gateway-id', label: 'Gateway ID', value: config.get('gateway-id'), type: 'input' },
    { key: 'workdir', label: '工作目录', value: config.getWorkDir(), type: 'input' },
    { key: 'auto-execute', label: '自动执行命令', value: config.get('auto-execute'), type: 'toggle' },
  ];

  const menuItems: ConfigItem[] = [
    ...configItems.map((item) => ({
      ...item,
      action: () => {
        if (item.type === 'select') {
          const currentIndex = modelOptions.findIndex((opt: ModelOption) => opt.value === item.value);
          const nextIndex = (currentIndex + 1) % modelOptions.length;
          config.set(item.key, modelOptions[nextIndex].value);
        } else if (item.type === 'toggle') {
          const currentValue = config.get(item.key) === 'true';
          config.set(item.key, currentValue ? 'false' : 'true');
        } else {
          setEditField(item.key);
          setEditValue(item.value);
        }
      }
    })),
    { key: 'close', label: '返回', value: '', type: 'action', action: onClose }
  ];

  useInput((input: string, key: { upArrow?: boolean; downArrow?: boolean; return?: boolean; escape?: boolean; ctrl?: boolean; meta?: boolean; delete?: boolean; backspace?: boolean }) => {
    if (editField) {
      if (key.return) {
        config.set(editField, editValue);
        setEditField(null);
        setEditValue('');
      } else if (key.escape) {
        setEditField(null);
        setEditValue('');
      } else if (key.backspace || key.delete) {
        setEditValue((prev: string) => prev.slice(0, -1));
      } else if (input && !key.ctrl && !key.meta) {
        setEditValue((prev: string) => prev + input);
      }
      return;
    }

    if (key.upArrow || input === 'w' || input === 'W') {
      setSelectedIndex((prev: number) => (prev - 1 + menuItems.length) % menuItems.length);
    } else if (key.downArrow || input === 's' || input === 'S') {
      setSelectedIndex((prev: number) => (prev + 1) % menuItems.length);
    } else if (key.return || input === 'o' || input === 'O' || input === ' ') {
      menuItems[selectedIndex].action?.();
    } else if (input === 'q' || input === 'Q' || key.escape) {
      onClose();
    }
  });

  const getDisplayValue = (item: ConfigItem): string => {
    if (item.key === editField) {
      return editValue;
    }
    if (item.type === 'password') {
      return item.value ? '******' : '';
    }
    if (item.type === 'select' && item.options) {
      const option = item.options.find((opt: ModelOption) => opt.value === item.value);
      return option?.label || item.value;
    }
    if (item.type === 'toggle') {
      return item.value === 'true' ? '开启' : '关闭';
    }
    return item.value;
  };

  return (
    <Box
      borderStyle="round"
      borderColor="#f97316"
      padding={1}
      flexDirection="column"
      width={60}
    >
      <Box marginBottom={2}>
        <Text color="#f97316" bold>应用设置</Text>
      </Box>

      {menuItems.map((item: ConfigItem, index: number) => {
        if (item.key === 'close') {
          return (
            <Box key={index} marginBottom={1} marginTop={2} borderTop>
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
          );
        }

        return (
          <Box key={index} marginBottom={1}>
            {index === selectedIndex && !editField ? (
              <Text color="#f97316">
                {'> '}{item.label}: {getDisplayValue(item)}
              </Text>
            ) : editField === item.key ? (
              <Text>
                <Text color="#6e7681">  {item.label}: </Text>
                <Text color="#f97316">{editValue}_</Text>
              </Text>
            ) : (
              <Text color="white">
                {'  '}{item.label}: {getDisplayValue(item)}
              </Text>
            )}
          </Box>
        );
      })}

      <Box marginTop={1} borderTop>
        <Text color="#6e7681">
          [↑↓/WS] 选择 | [Enter/O/空格] 编辑 | [Q/Esc] 返回
        </Text>
      </Box>
    </Box>
  );
};
