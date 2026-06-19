import React, { useState, useEffect, useRef } from 'react';
import { Box, Text } from 'ink';
import { useInput } from 'ink';
import { ConfigManager } from '../utils/config.js';

interface SetupPageProps {
  config: ConfigManager;
  onComplete: () => void;
}

export const SetupPage: React.FC<SetupPageProps> = ({ config, onComplete }) => {
  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [model, setModel] = useState('@cf/meta/llama-3.1-8b-instruct');
  const [gatewayId, setGatewayId] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [showToken, setShowToken] = useState(false);
  
  const inputRef = useRef('');

  useEffect(() => {
    inputRef.current = inputValue;
  }, [inputValue]);

  const steps = [
    { label: 'Cloudflare Account ID', field: 'userId', placeholder: '请输入您的 Cloudflare Account ID' },
    { label: 'API Token', field: 'apiToken', placeholder: '请输入您的 Cloudflare API Token', isSecret: true },
    { label: 'AI Model', field: 'model', placeholder: '请输入模型名称 (默认: @cf/meta/llama-3.1-8b-instruct)' },
    { label: 'Gateway ID (可选)', field: 'gatewayId', placeholder: '请输入 Gateway ID (可选，直接回车跳过)' },
  ];

  const handleNext = () => {
    switch (step) {
      case 0:
        setUserId(inputValue);
        setInputValue('');
        setStep(1);
        break;
      case 1:
        setApiToken(inputValue);
        setInputValue('');
        setStep(2);
        break;
      case 2:
        setModel(inputValue || '@cf/meta/llama-3.1-8b-instruct');
        setInputValue('');
        setStep(3);
        break;
      case 3:
        setGatewayId(inputValue);
        config.set('user-id', userId);
        config.set('api-token', apiToken);
        config.set('model', model);
        if (inputValue) {
          config.set('gateway-id', inputValue);
        }
        onComplete();
        break;
    }
  };

  useInput((input, key) => {
    if (key.return) {
      handleNext();
    } else if (key.backspace || key.delete) {
      setInputValue(inputValue.slice(0, -1));
    } else if (input && !key.ctrl && !key.meta) {
      setInputValue(inputValue + input);
    }
  });

  return (
    <Box flexDirection="column" padding={2}>
      <Box marginBottom={1}>
        <Text color="#f97316" bold>欢迎使用 RertCLI</Text>
      </Box>
      <Box marginBottom={1}>
        <Text color="#6e7681">请配置您的 Cloudflare AI 连接</Text>
      </Box>
      
      <Box marginBottom={1}>
        <Text color="#6e7681">步骤 {step + 1} / {steps.length}</Text>
      </Box>
      
      <Box marginBottom={1}>
        <Text color="white">{steps[step].label}:</Text>
      </Box>
      
      <Box borderStyle="round" borderColor="#6e7681" paddingX={1} marginBottom={1}>
        <Text color={showToken ? 'white' : 'white'}>
          {steps[step].isSecret && !showToken 
            ? '*'.repeat(inputValue.length) || steps[step].placeholder
            : inputValue || steps[step].placeholder}
        </Text>
      </Box>
      
      <Box>
        <Text color="#6e7681" italic>按回车继续，Backspace删除</Text>
      </Box>
    </Box>
  );
};
