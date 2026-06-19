export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  isPinned: boolean;
}

export interface AIRequest {
  messages: Message[];
  onChunk?: (chunk: string) => void;
  onComplete?: (response: string) => void;
  onError?: (error: Error) => void;
}

export interface AIProvider {
  sendRequest(request: AIRequest): Promise<void>;
}
