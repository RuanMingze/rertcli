import { create } from 'zustand';
import { Session, Message } from '../types/index.js';

interface AppState {
  sessions: Session[];
  currentSessionId: string | null;
  isLoading: boolean;
  inputText: string;
  sidebarCollapsed: boolean;
  
  setSessions: (sessions: Session[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addMessage: (message: Message) => void;
  updateLastAIMessage: (content: string) => void;
  setIsLoading: (loading: boolean) => void;
  setInputText: (text: string) => void;
  toggleSidebar: () => void;
  createNewSession: () => void;
  deleteSession: (sessionId: string) => void;
  renameSession: (sessionId: string, newTitle: string) => void;
  togglePinSession: (sessionId: string) => void;
}

export const useStore = create<AppState>((set) => ({
  sessions: [],
  currentSessionId: null,
  isLoading: false,
  inputText: '',
  sidebarCollapsed: false,
  
  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (sessionId) => set({ currentSessionId: sessionId }),
  addMessage: (message) => set((state) => {
    const currentSession = state.sessions.find(s => s.id === state.currentSessionId);
    if (!currentSession) return state;
    return {
      sessions: state.sessions.map(s => 
        s.id === state.currentSessionId 
          ? { ...s, messages: [...s.messages, message] }
          : s
      )
    };
  }),
  updateLastAIMessage: (content) => set((state) => {
    const currentSession = state.sessions.find(s => s.id === state.currentSessionId);
    if (!currentSession || currentSession.messages.length === 0) return state;
    const lastMessage = currentSession.messages[currentSession.messages.length - 1];
    if (lastMessage.role !== 'assistant') return state;
    return {
      sessions: state.sessions.map(s => 
        s.id === state.currentSessionId 
          ? { 
              ...s, 
              messages: s.messages.map((msg, idx) => 
                idx === s.messages.length - 1 
                  ? { ...msg, content }
                  : msg
              ) 
            }
          : s
      )
    };
  }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setInputText: (text) => set({ inputText: text }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  createNewSession: () => {
    const newSession: Session = {
      id: Date.now().toString(),
      title: '新对话',
      messages: [],
      createdAt: new Date(),
      isPinned: false,
    };
    set((state) => ({
      sessions: [...state.sessions, newSession],
      currentSessionId: newSession.id,
    }));
  },
  deleteSession: (sessionId) => set((state) => {
    const newSessions = state.sessions.filter(s => s.id !== sessionId);
    const newCurrentId = state.currentSessionId === sessionId 
      ? (newSessions.length > 0 ? newSessions[0].id : null)
      : state.currentSessionId;
    return { sessions: newSessions, currentSessionId: newCurrentId };
  }),
  renameSession: (sessionId, newTitle) => set((state) => ({
    sessions: state.sessions.map(s => 
      s.id === sessionId ? { ...s, title: newTitle } : s
    )
  })),
  togglePinSession: (sessionId) => set((state) => ({
    sessions: state.sessions.map(s => 
      s.id === sessionId ? { ...s, isPinned: !s.isPinned } : s
    )
  })),
}));
