import * as fs from 'fs';
import * as path from 'path';
import { Session, Message } from '../types/index.js';

export class StorageManager {
  private storagePath: string;

  constructor(dialoguePath: string) {
    this.storagePath = dialoguePath;
    if (!fs.existsSync(this.storagePath)) {
      fs.mkdirSync(this.storagePath, { recursive: true });
    }
  }

  saveSessions(sessions: Session[]): void {
    const sortedSessions = [...sessions].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const data = sortedSessions.map(session => ({
      ...session,
      messages: session.messages.map(msg => ({
        ...msg,
        timestamp: msg.timestamp instanceof Date ? msg.timestamp.toISOString() : msg.timestamp
      })),
      createdAt: session.createdAt instanceof Date ? session.createdAt.toISOString() : session.createdAt
    }));
    
    const indexPath = path.join(this.storagePath, 'index.json');
    fs.writeFileSync(indexPath, JSON.stringify(data, null, 2), 'utf-8');
  }

  loadSessions(): Session[] {
    const indexPath = path.join(this.storagePath, 'index.json');
    
    if (!fs.existsSync(indexPath)) {
      return [];
    }
    
    try {
      const data = fs.readFileSync(indexPath, 'utf-8');
      const parsed = JSON.parse(data);
      
      return parsed.map((session: any) => ({
        ...session,
        isPinned: session.isPinned || false,
        messages: session.messages.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        })),
        createdAt: new Date(session.createdAt)
      }));
    } catch {
      return [];
    }
  }

  exportSession(session: Session, exportPath: string): void {
    const data = {
      ...session,
      messages: session.messages.map(msg => ({
        ...msg,
        timestamp: msg.timestamp instanceof Date ? msg.timestamp.toISOString() : msg.timestamp
      })),
      createdAt: session.createdAt instanceof Date ? session.createdAt.toISOString() : session.createdAt
    };
    
    const filePath = path.join(exportPath, `${session.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }
}
