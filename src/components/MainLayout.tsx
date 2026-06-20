import React, { useState, useEffect, useRef } from 'react';
import { Box } from 'ink';
import { useInput } from 'ink';
import { Sidebar } from './Sidebar.js';
import { ChatArea } from './ChatArea.js';
import { SessionSettings } from './SessionSettings.js';
import { AppSettings } from './AppSettings.js';
import { RenameDialog } from './RenameDialog.js';
import { SetupPage } from './SetupPage.js';
import { ConfirmDialog } from './ConfirmDialog.js';
import { useStore } from '../store/useStore.js';
import { ConfigManager } from '../utils/config.js';
import { Message } from '../types/index.js';
import { CloudflareAIProvider } from '../utils/cloudflare.js';
import { CommandProcessor, ParsedCommand, CommandResult } from '../utils/commandProcessor.js';

interface MainLayoutProps {
  config: ConfigManager;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ config }) => {
  const { 
    sessions, 
    currentSessionId, 
    setCurrentSession, 
    createNewSession, 
    deleteSession, 
    renameSession, 
    togglePinSession,
    addMessage,
    updateLastAIMessage,
    setIsLoading,
    isLoading,
    setInputText,
    inputText,
    sidebarCollapsed,
    toggleSidebar
  } = useStore();
  
  const [showSettings, setShowSettings] = useState(false);
  const [showAppSettings, setShowAppSettings] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingCommand, setPendingCommand] = useState<ParsedCommand | null>(null);
  const [commandResult, setCommandResult] = useState<CommandResult | null>(null);
  const [autoExecute, setAutoExecute] = useState(config.get('auto-execute') === 'true');
  const inputRef = useRef(inputText);
  const providerRef = useRef<CloudflareAIProvider | null>(null);

  useEffect(() => {
    inputRef.current = inputText;
  }, [inputText]);

  useEffect(() => {
    if (!config.hasApiConfig()) {
      setShowSetup(true);
    }
  }, [config]);

  // 确保有会话
  useEffect(() => {
    if (sessions.length === 0) {
      createNewSession();
    }
  }, [sessions, createNewSession]);

  const handleSendMessage = async () => {
    if (isLoading || !inputRef.current.trim()) return;
    
    // 确保有当前会话
    if (!currentSessionId) {
      createNewSession();
      return;
    }
    
    const userInput = inputRef.current;
    
    // 添加用户消息
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userInput,
      timestamp: new Date(),
    };
    addMessage(userMessage);
    setInputText('');

    setIsLoading(true);

    // 重要：从 store 获取最新的 sessions
    const latestSessions = useStore.getState().sessions;
    const latestCurrentId = useStore.getState().currentSessionId;
    const currentSession = latestSessions.find(s => s.id === latestCurrentId);
    
    if (!currentSession) {
      setIsLoading(false);
      return;
    }

    // 添加 AI 消息占位符
    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    addMessage(aiMessage);

    let accumulatedContent = '';

    try {
      const provider = new CloudflareAIProvider({
        accountId: config.get('user-id'),
        apiToken: config.get('api-token'),
        model: config.get('model'),
        gatewayId: config.get('gateway-id'),
        workdir: config.getWorkDir()
      });
      providerRef.current = provider;

      await provider.sendRequest({
        messages: currentSession.messages,
        onChunk: (chunk) => {
          accumulatedContent += chunk;
          updateLastAIMessage(accumulatedContent);
        },
        onComplete: async () => {
          setIsLoading(false);
          
          const parsedCommand = CommandProcessor.parseCommand(accumulatedContent);
          if (parsedCommand && parsedCommand.type) {
            setPendingCommand(parsedCommand);
            if (autoExecute) {
              handleCommandConfirm();
            } else {
              setShowConfirmDialog(true);
            }
          }
        },
        onError: (error) => {
          updateLastAIMessage(`错误: ${error.message}`);
          setIsLoading(false);
        }
      });
    } catch (error) {
      updateLastAIMessage(`错误: ${error instanceof Error ? error.message : String(error)}`);
      setIsLoading(false);
    }
  };

  // 取消AI回答
  const handleCancelResponse = () => {
    if (isLoading && providerRef.current) {
      providerRef.current.cancel();
      setIsLoading(false);
      updateLastAIMessage('（回答已取消）');
    }
  };

  // 只有在主界面时才处理输入
  useInput((input, key) => {
    if (showSetup || showSettings || showAppSettings || showRenameDialog || showConfirmDialog) {
      // 子组件会自己处理输入
      return;
    }

    // U 键取消AI回答（仅在AI回复时且输入框为空时生效）
    if ((input === 'u' || input === 'U') && isLoading && inputRef.current === '') {
      handleCancelResponse();
      return;
    }

    if (key.return) {
      handleSendMessage();
      return;
    }

    if (key.backspace || key.delete) {
      setInputText(inputRef.current.slice(0, -1));
      return;
    }

    if (input && !key.ctrl && !key.meta) {
      // 优先处理单键命令（只有在输入框为空时才生效）
      if (inputRef.current === '') {
        if (input === 'a' || input === 'A') {
          createNewSession();
          return;
        } else if (input >= '1' && input <= '9') {
          const index = parseInt(input) - 1;
          const sortedSessions = [...sessions].sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return 0;
          });
          if (index < sortedSessions.length) {
            setCurrentSession(sortedSessions[index].id);
          }
          return;
        } else if (input === 'm' || input === 'M') {
          if (sessions.length > 0) {
            setShowSettings(true);
          }
          return;
        } else if (input === 'c' || input === 'C') {
          setShowAppSettings(true);
          return;
        }
      }

      // 普通输入
      setInputText(inputRef.current + input);
    }

    // 侧边栏切换快捷键（无论是否有输入都生效）
    if (input === 's' || input === 'S') {
      if (inputRef.current === '') {
        toggleSidebar();
      }
    }
  });

  const handleDelete = () => {
    if (currentSessionId) {
      deleteSession(currentSessionId);
    }
    setShowSettings(false);
  };

  const handleTogglePin = () => {
    if (currentSessionId) {
      togglePinSession(currentSessionId);
    }
    setShowSettings(false);
  };

  const handleRename = () => {
    setShowSettings(false);
    setShowRenameDialog(true);
  };

  const handleRenameConfirm = (newTitle: string) => {
    if (currentSessionId) {
      renameSession(currentSessionId, newTitle);
    }
    setShowRenameDialog(false);
  };

  const handleSetupComplete = () => {
    setShowSetup(false);
  };

  const handleCommandConfirm = async () => {
    if (!pendingCommand) return;

    let result: CommandResult;
    const workdir = config.getWorkDir();

    if (pendingCommand.type === 'writefile' && pendingCommand.filepath && pendingCommand.filetext) {
      result = await CommandProcessor.executeWriteFile(pendingCommand.filepath, pendingCommand.filetext, workdir);
    } else if (pendingCommand.type === 'rewrite' && pendingCommand.filepath && pendingCommand.filetext) {
      result = await CommandProcessor.executeRewrite(pendingCommand.filepath, pendingCommand.filetext, workdir);
    } else if (pendingCommand.type === 'edit' && pendingCommand.filepath && pendingCommand.oldtext && pendingCommand.filetext) {
      result = await CommandProcessor.executeEdit(pendingCommand.filepath, pendingCommand.oldtext, pendingCommand.filetext, workdir);
    } else if (pendingCommand.type === 'exec' && pendingCommand.command) {
      result = await CommandProcessor.executeCommand(pendingCommand.command);
    } else if (pendingCommand.type === 'cd' && pendingCommand.directory) {
      result = await CommandProcessor.executeCd(pendingCommand.directory, workdir);
      if (result.success) {
        const absolutePath = CommandProcessor.resolvePath(pendingCommand.directory, workdir);
        config.set('workdir', absolutePath);
      }
    } else if (pendingCommand.type === 'cat' && pendingCommand.filepath) {
      result = await CommandProcessor.executeCat(pendingCommand.filepath, workdir);
    } else if (pendingCommand.type === 'ls') {
      result = await CommandProcessor.executeLs(pendingCommand.directory || '', workdir);
    } else if (pendingCommand.type === 'copy' && pendingCommand.filepath && pendingCommand.destpath) {
      result = await CommandProcessor.executeCopy(pendingCommand.filepath, pendingCommand.destpath, workdir);
    } else if (pendingCommand.type === 'move' && pendingCommand.filepath && pendingCommand.destpath) {
      result = await CommandProcessor.executeMove(pendingCommand.filepath, pendingCommand.destpath, workdir);
    } else if (pendingCommand.type === 'delete' && pendingCommand.filepath) {
      result = await CommandProcessor.executeDelete(pendingCommand.filepath, workdir);
    } else {
      result = { success: false, message: '无效的命令参数' };
    }

    setCommandResult(result);
    setShowConfirmDialog(false);
    
    const latestSessions = useStore.getState().sessions;
    const latestCurrentId = useStore.getState().currentSessionId;
    let currentSession = latestSessions.find(s => s.id === latestCurrentId);
    
    if (currentSession && currentSession.messages.length > 0) {
      const lastMessage = currentSession.messages[currentSession.messages.length - 1];
      if (lastMessage.role === 'assistant') {
        const resultText = '\n\n--- 命令执行结果 ---\n' + (result.success ? '✓ 成功' : '✗ 失败') + '\n' + result.message;
        updateLastAIMessage(lastMessage.content + resultText);
      }
    }
    
    setTimeout(() => {
      setCommandResult(null);
      setPendingCommand(null);
      
      const newSessions = useStore.getState().sessions;
      const newCurrentId = useStore.getState().currentSessionId;
      currentSession = newSessions.find(s => s.id === newCurrentId);
      
      if (currentSession && currentSession.messages.length > 0) {
        sendSummaryRequest(result);
      }
    }, 500);
  };

  const handleCommandConfirmAuto = () => {
    setAutoExecute(true);
    config.set('auto-execute', 'true');
    handleCommandConfirm();
  };

  const sendSummaryRequest = async (result: CommandResult) => {
    setIsLoading(true);
    
    const latestSessions = useStore.getState().sessions;
    const latestCurrentId = useStore.getState().currentSessionId;
    const currentSession = latestSessions.find(s => s.id === latestCurrentId);
    
    if (!currentSession) {
      setIsLoading(false);
      return;
    }

    const summaryPrompt = `命令执行结果：${result.success ? '成功' : '失败'}\n${result.message}\n\n请继续执行下一步操作，如果任务已完成请用自然语言总结给用户。\n\n可用命令格式：/term: rertai.cat/filepath="文件路径" 或 /term: rertai.edit/filepath="文件路径"/oldtext="旧内容"/newtext="新内容"`;
    
    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    addMessage(aiMessage);

    let accumulatedContent = '';

    try {
      const provider = new CloudflareAIProvider({
        accountId: config.get('user-id'),
        apiToken: config.get('api-token'),
        model: config.get('model'),
        gatewayId: config.get('gateway-id'),
        workdir: config.getWorkDir()
      });
      providerRef.current = provider;

      await provider.sendRequest({
        messages: [...currentSession.messages, { role: 'user', content: summaryPrompt } as any],
        onChunk: (chunk) => {
          accumulatedContent += chunk;
          updateLastAIMessage(accumulatedContent);
        },
        onComplete: () => {
          setIsLoading(false);
          
          const parsedCommand = CommandProcessor.parseCommand(accumulatedContent);
          if (parsedCommand && parsedCommand.type) {
            setPendingCommand(parsedCommand);
            if (autoExecute) {
              handleCommandConfirm();
            } else {
              setShowConfirmDialog(true);
            }
          }
        },
        onError: (error) => {
          updateLastAIMessage(`错误: ${error.message}`);
          setIsLoading(false);
        }
      });
    } catch (error) {
      updateLastAIMessage(`错误: ${error instanceof Error ? error.message : String(error)}`);
      setIsLoading(false);
    }
  };

  const handleCommandCancel = () => {
    setShowConfirmDialog(false);
    setPendingCommand(null);
    
    const latestSessions = useStore.getState().sessions;
    const latestCurrentId = useStore.getState().currentSessionId;
    const currentSession = latestSessions.find(s => s.id === latestCurrentId);
    
    if (currentSession && currentSession.messages.length > 0) {
      const lastMessage = currentSession.messages[currentSession.messages.length - 1];
      if (lastMessage.role === 'assistant') {
        updateLastAIMessage(lastMessage.content + '\n\n--- 命令已取消 ---');
      }
    }
  };

  if (showSetup) {
    return (
      <Box flexDirection="column" height="100%">
        <SetupPage config={config} onComplete={handleSetupComplete} />
      </Box>
    );
  }

  if (showSettings) {
    return (
      <Box flexDirection="row" height="100%">
        <Sidebar />
        <Box flexDirection="column" flexGrow={1}>
          <Box flexGrow={1} />
          <SessionSettings
            onClose={() => setShowSettings(false)}
            onDelete={handleDelete}
            onRename={handleRename}
            onTogglePin={handleTogglePin}
          />
        </Box>
      </Box>
    );
  }

  if (showAppSettings) {
    return (
      <Box flexDirection="row" height="100%">
        <Sidebar />
        <Box flexDirection="column" flexGrow={1}>
          <Box flexGrow={1} />
          <AppSettings
            config={config}
            onClose={() => setShowAppSettings(false)}
          />
        </Box>
      </Box>
    );
  }

  if (showRenameDialog) {
    return (
      <Box flexDirection="row" height="100%">
        <Sidebar />
        <Box flexDirection="column" flexGrow={1}>
          <Box flexGrow={1} />
          <RenameDialog
            initialTitle={sessions.find(s => s.id === currentSessionId)?.title || ''}
            onConfirm={handleRenameConfirm}
            onCancel={() => setShowRenameDialog(false)}
          />
        </Box>
      </Box>
    );
  }

  if (showConfirmDialog && pendingCommand) {
    let commandInfo: string;
    let commandType: string;
    
    if (pendingCommand.type === 'writefile') {
      commandInfo = `写入文件: ${pendingCommand.filepath}`;
      commandType = '文件写入';
    } else if (pendingCommand.type === 'rewrite') {
      const textPreview = pendingCommand.filetext && pendingCommand.filetext.length > 50 
        ? pendingCommand.filetext.substring(0, 50) + '...' 
        : pendingCommand.filetext;
      commandInfo = `重写文件: ${pendingCommand.filepath}\n新内容预览: "${textPreview}"`;
      commandType = '文件重写';
    } else if (pendingCommand.type === 'edit') {
      const oldTextPreview = pendingCommand.oldtext && pendingCommand.oldtext.length > 30 
        ? pendingCommand.oldtext.substring(0, 30) + '...' 
        : pendingCommand.oldtext;
      const newTextPreview = pendingCommand.filetext && pendingCommand.filetext.length > 30 
        ? pendingCommand.filetext.substring(0, 30) + '...' 
        : pendingCommand.filetext;
      commandInfo = `编辑文件: ${pendingCommand.filepath}\n替换: "${oldTextPreview}" -> "${newTextPreview}"`;
      commandType = '文件编辑';
    } else if (pendingCommand.type === 'cd') {
      commandInfo = `切换目录: ${pendingCommand.directory}`;
      commandType = '目录切换';
    } else if (pendingCommand.type === 'cat') {
      commandInfo = `查看文件: ${pendingCommand.filepath}`;
      commandType = '查看文件';
    } else if (pendingCommand.type === 'ls') {
      commandInfo = `列出目录: ${pendingCommand.directory || '当前目录'}`;
      commandType = '列出目录';
    } else if (pendingCommand.type === 'copy') {
      commandInfo = `复制文件: ${pendingCommand.filepath} -> ${pendingCommand.destpath}`;
      commandType = '文件复制';
    } else if (pendingCommand.type === 'move') {
      commandInfo = `移动文件: ${pendingCommand.filepath} -> ${pendingCommand.destpath}`;
      commandType = '文件移动';
    } else if (pendingCommand.type === 'delete') {
      commandInfo = `删除文件: ${pendingCommand.filepath}`;
      commandType = '文件删除';
    } else {
      commandInfo = `执行命令: ${pendingCommand.command}`;
      commandType = '命令执行';
    }
    
    return (
      <ConfirmDialog
        title="确认执行操作"
        message={commandInfo}
        commandType={commandType}
        onConfirm={handleCommandConfirm}
        onConfirmAuto={handleCommandConfirmAuto}
        onCancel={handleCommandCancel}
      />
    );
  }

  return (
    <Box flexDirection="row" height="100%">
      {!sidebarCollapsed && <Sidebar />}
      <ChatArea config={config} />
    </Box>
  );
};
