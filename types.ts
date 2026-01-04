
export interface ProjectConfig {
  title: string;
  genre: string;
  tone: string;
  model: string;
  writing_style: string;
}

export interface ReferenceItem {
  id: string;
  title: string;
  content: string;
}

export interface WorldStage {
  id: string;
  name: string;      // e.g., "家鄉", "魔法學院", "首都"
  description: string;
  isActive: boolean; // Is this the current stage of the story?
}

export interface Project {
  id: string;
  config: ProjectConfig;
  chars: string;
  world: string;
  worldStages: WorldStage[]; // New: Timeline of environments
  summary: string; // The "Memory"
  drafts: Draft[];
  references: ReferenceItem[]; 
}

export interface Draft {
  id: string;
  timestamp: string;
  content: string;
  summary?: string;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  WRITER = 'WRITER',
  WORLD_BIBLE = 'WORLD_BIBLE',
  REFERENCES = 'REFERENCES', 
  SETTINGS = 'SETTINGS',
}
