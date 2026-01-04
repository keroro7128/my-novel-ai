
import { Project, Draft, ProjectConfig, ReferenceItem, WorldStage } from '../types';

const STORAGE_KEY = 'lna_projects';

// Helper to simulate delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const getProjects = (): Project[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to parse projects from local storage", e);
    return [];
  }
};

export const saveProject = (project: Project): void => {
  const projects = getProjects();
  const index = projects.findIndex(p => p.id === project.id);
  if (index >= 0) {
    projects[index] = project;
  } else {
    projects.push(project);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
};

export const createProject = (title: string): Project => {
  const newProject: Project = {
    id: Date.now().toString(),
    config: {
      title,
      genre: '奇幻',
      tone: '史詩',
      model: 'llama3',
      writing_style: '第三人稱全知視角'
    },
    chars: '# 角色設定\n\n- 主角: 一位勇敢的戰士。',
    world: '# 世界觀設定\n\n請參考時間軸分頁查看詳細場景演變。',
    worldStages: [
        { id: '1', name: '初始村莊', description: '主角長大的地方，寧靜祥和。', isActive: true },
        { id: '2', name: '冒險公會', description: '新手冒險者聚集地，充滿機遇與爭吵。', isActive: false }
    ],
    summary: '## 目前劇情\n\n冒險即將開始。',
    drafts: [],
    references: []
  };
  saveProject(newProject);
  return newProject;
};

export const updateProjectFile = (projectId: string, fileType: 'chars' | 'world' | 'summary', content: string) => {
  const projects = getProjects();
  const project = projects.find(p => p.id === projectId);
  if (project) {
    project[fileType] = content;
    saveProject(project);
  }
};

export const updateProjectConfig = (projectId: string, config: ProjectConfig) => {
  const projects = getProjects();
  const project = projects.find(p => p.id === projectId);
  if (project) {
    project.config = config;
    saveProject(project);
  }
};

export const updateWorldStages = (projectId: string, stages: WorldStage[]) => {
    const projects = getProjects();
    const project = projects.find(p => p.id === projectId);
    if (project) {
        project.worldStages = stages;
        // Auto-sync stages to world.md text for AI context
        const worldText = "# 世界觀與場景演變 (Timeline)\n\n" + 
            stages.map(s => `### [${s.isActive ? '目前階段' : '階段'}] ${s.name}\n${s.description}`).join('\n\n');
        project.world = worldText;
        saveProject(project);
    }
}

export const addDraft = (projectId: string, content: string) => {
    const projects = getProjects();
    const project = projects.find(p => p.id === projectId);
    if (project) {
        const newDraft: Draft = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            content
        };
        project.drafts.push(newDraft);
        saveProject(project);
        return newDraft;
    }
    return null;
}

export const addReference = (projectId: string, title: string, content: string) => {
  const projects = getProjects();
  const project = projects.find(p => p.id === projectId);
  if (project) {
    if (!project.references) project.references = []; // Backward compatibility
    const newRef: ReferenceItem = {
      id: Date.now().toString(),
      title,
      content
    };
    project.references.push(newRef);
    saveProject(project);
    return newRef;
  }
  return null;
};

export const deleteReference = (projectId: string, refId: string) => {
  const projects = getProjects();
  const project = projects.find(p => p.id === projectId);
  if (project && project.references) {
    project.references = project.references.filter(r => r.id !== refId);
    saveProject(project);
  }
};
