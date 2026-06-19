
## 1. Architecture Design
```mermaid
graph TB
    A[App.tsx] --&gt; B[MainLayout]
    B --&gt; C[Sidebar]
    B --&gt; D[ChatArea]
    B --&gt; E[InputArea]
    D --&gt; F[MessageList]
    F --&gt; G[UserMessage]
    F --&gt; H[AIMessage]
    F --&gt; I[LoadingIndicator]
    E --&gt; J[TextInput]
    E --&gt; K[SubmitButton]
    A --&gt; L[useStore]
    L --&gt; M[State Management]
    L --&gt; N[Action Handlers]
    N --&gt; O[AI Request Interface]
```

## 2. Technology Description
- Frontend: React@18 + Ink@4 + TypeScript
- State Management: Zustand
- Build Tool: tsx + TypeScript
- CLI Runner: tsx

## 3. File Structure
```
src/
├── components/
│   ├── MainLayout.tsx
│   ├── Sidebar.tsx
│   ├── ChatArea.tsx
│   ├── InputArea.tsx
│   ├── MessageList.tsx
│   ├── UserMessage.tsx
│   ├── AIMessage.tsx
│   └── LoadingIndicator.tsx
├── hooks/
│   └── useChat.ts
├── store/
│   └── useStore.ts
├── types/
│   └── index.ts
├── utils/
│   └── ai.ts
└── index.tsx
```

## 4. Type Definitions
```typescript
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
}

export interface AIRequest {
  messages: Message[];
  onChunk?: (chunk: string) =&gt; void;
  onComplete?: (response: string) =&gt; void;
  onError?: (error: Error) =&gt; void;
}

export interface AIProvider {
  sendRequest(request: AIRequest): Promise&lt;void&gt;;
}
```

## 5. State Management
### 5.1 Store Definition
```typescript
import { create } from 'zustand';
import { Session, Message } from '../types';

interface AppState {
  sessions: Session[];
  currentSessionId: string | null;
  isLoading: boolean;
  inputText: string;
  sidebarCollapsed: boolean;
  
  setSessions: (sessions: Session[]) =&gt; void;
  setCurrentSession: (sessionId: string) =&gt; void;
  addMessage: (message: Message) =&gt; void;
  setIsLoading: (loading: boolean) =&gt; void;
  setInputText: (text: string) =&gt; void;
  toggleSidebar: () =&gt; void;
  createNewSession: () =&gt; void;
}

export const useStore = create&lt;AppState&gt;((set, get) =&gt; ({
  sessions: [],
  currentSessionId: null,
  isLoading: false,
  inputText: '',
  sidebarCollapsed: false,
  
  setSessions: (sessions) =&gt; set({ sessions }),
  setCurrentSession: (sessionId) =&gt; set({ currentSessionId: sessionId }),
  addMessage: (message) =&gt; set((state) =&gt; {
    const currentSession = state.sessions.find(s =&gt; s.id === state.currentSessionId);
    if (!currentSession) return state;
    return {
      sessions: state.sessions.map(s =&gt; 
        s.id === state.currentSessionId 
          ? { ...s, messages: [...s.messages, message] }
          : s
      )
    };
  }),
  setIsLoading: (loading) =&gt; set({ isLoading: loading }),
  setInputText: (text) =&gt; set({ inputText: text }),
  toggleSidebar: () =&gt; set((state) =&gt; ({ sidebarCollapsed: !state.sidebarCollapsed })),
  createNewSession: () =&gt; {
    const newSession: Session = {
      id: Date.now().toString(),
      title: 'New Session',
      messages: [],
      createdAt: new Date(),
    };
    set((state) =&gt; ({
      sessions: [...state.sessions, newSession],
      currentSessionId: newSession.id,
    }));
  },
}));
```

## 6. AI Request Interface
预留的AI请求接口，便于后续集成实际功能：

```typescript
// src/utils/ai.ts
import { AIRequest, AIProvider } from '../types';

export class MockAIProvider implements AIProvider {
  async sendRequest(request: AIRequest): Promise&lt;void&gt; {
    // 模拟AI响应
    const mockResponse = "这是一个模拟的AI回复。在实际集成AI服务后，这里将调用真实的API。";
    
    let currentIndex = 0;
    const interval = setInterval(() =&gt; {
      if (currentIndex &lt; mockResponse.length) {
        const chunk = mockResponse[currentIndex];
        request.onChunk?.(chunk);
        currentIndex++;
      } else {
        clearInterval(interval);
        request.onComplete?.(mockResponse);
      }
    }, 30);
  }
}

export const aiProvider = new MockAIProvider();
```
