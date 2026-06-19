import { AIRequest, AIProvider } from '../types/index.js';

export class CloudflareAIProvider implements AIProvider {
  private baseUrl: string;
  private apiToken: string;
  private model: string;
  private workdir: string;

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

重要规则：
1. 你具备文件操作和命令执行能力
2. 使用 /term: 命令格式执行操作：
   - 文件写入：/term: rertai.writefile/filepath="文件路径"/filetext="文件内容"
   - 命令执行：/term: rertai.exec/cmd="命令"
3. 带空格的内容必须用双引号包裹
4. 不要使用 Markdown 格式输出，使用纯文本
5. 直接输出命令，不要预先描述或模拟任何结果
6. 不要输出"执行完毕"、"文件列表如下"等模拟信息，直接输出命令
7. 命令执行后，用自然语言总结结果给用户`
      };

      const messages = [
        systemPrompt,
        ...request.messages.map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      ];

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
        })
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
      request.onError?.(error instanceof Error ? error : new Error(String(error)));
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
