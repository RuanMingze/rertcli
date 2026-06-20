import { AIRequest, AIProvider } from '../types/index.js';

export class CloudflareAIProvider implements AIProvider {
  private baseUrl: string;
  private apiToken: string;
  private model: string;
  private workdir: string;
  private abortController: AbortController | null = null;

  constructor(config: {
    gatewayId?: string;
    apiToken: string;
    accountId: string;
    model: string;
    workdir?: string;
  }) {
    this.apiToken = config.apiToken;
    this.model = config.model;
    this.workdir = config.workdir || process.cwd();
    
    // API 端点
    this.baseUrl = `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/ai`;
  }

  cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  async sendRequest(request: AIRequest): Promise<void> {
    // 如果没有配置，使用模拟响应
    if (!this.apiToken) {
      await this.sendMockRequest(request);
      return;
    }

    try {
      // API 路径
      const url = `${this.baseUrl}/run/${this.model}`;
      
      const systemPrompt = {
        role: 'system' as const,
        content: `你是 RertCLI，一个命令行 AI 助手。

当前工作目录：${this.workdir}

命令格式：
- 必须以 /term: 开头
- 列出目录：/term: rertai.ls/dir="目录路径"
- 查看文件：/term: rertai.cat/filepath="文件路径"
- 文件写入：/term: rertai.writefile/filepath="文件路径"/filetext="文件内容"
- 文件编辑：/term: rertai.edit/filepath="文件路径"/oldtext="旧内容"/newtext="新内容"
- 文件重写：/term: rertai.rewrite/filepath="文件路径"/filetext="新内容"
- 文件复制：/term: rertai.copy/src="源路径"/dest="目标路径"
- 文件移动：/term: rertai.move/src="源路径"/dest="目标路径"
- 文件删除：/term: rertai.delete/filepath="文件路径"
- 切换目录：/term: rertai.cd/dir="目录路径"
- 命令执行：/term: rertai.exec/cmd="命令"

规则：
1. 仅输出命令，不要输出任何解释、描述或对话文本
2. 参数值必须用双引号包裹
3. 每次输出一条命令
4. 翻译完整文件时：先用 cat 读取内容，再用 rewrite 重写整个文件
5. 修改部分内容时：先用 cat 读取内容，再用 edit 修改指定内容
6. 不要输出模拟对话或示例格式
7. 命令执行成功后用自然语言总结给用户`
      };

      const messages = [
        systemPrompt,
        ...request.messages.map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      ];

      this.abortController = new AbortController();

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages,
          stream: true,
          max_tokens: 4096
        }),
        signal: this.abortController.signal
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API请求失败: ${response.status} ${errorText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('无法读取响应流');
      }

      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          // 流结束时处理剩余的 buffer
          if (buffer.trim()) {
            const lines = buffer.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  request.onComplete?.('');
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.response) {
                    request.onChunk?.(parsed.response);
                  }
                } catch (e) {
                  // 忽略解析错误
                }
              }
            }
          }
          break;
        }
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              request.onComplete?.('');
              return;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.response) {
                request.onChunk?.(parsed.response);
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      request.onComplete?.('');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      // 忽略用户主动取消的操作
      if (errorMessage.includes('aborted') || errorMessage.includes('AbortError')) {
        return;
      }
      request.onError?.(error instanceof Error ? error : new Error(errorMessage));
    }
  }

  private async sendMockRequest(request: AIRequest): Promise<void> {
    // 模拟 AI 响应
    const mockResponse = '这是一个模拟的 AI 响应。\n\n请配置 Cloudflare API 以获得真实响应。';
    let currentIndex = 0;

    // 模拟流式输出
    const interval = setInterval(() => {
      if (currentIndex < mockResponse.length) {
        request.onChunk?.(mockResponse[currentIndex]);
        currentIndex++;
      } else {
        clearInterval(interval);
        request.onComplete?.('');
      }
    }, 50);

    // 超时保护
    setTimeout(() => {
      clearInterval(interval);
      request.onComplete?.('');
    }, 5000);
  }
}
