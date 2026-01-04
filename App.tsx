import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { WorldBibleEditor } from './components/WorldBibleEditor';
import { Writer } from './components/Writer';
import { SettingsEditor } from './components/SettingsEditor';
import { CreateProjectModal } from './components/CreateProjectModal';
import { ProjectSelector } from './components/ProjectSelector';
import { ReferenceManager } from './components/ReferenceManager';
import { ViewMode, Project } from './types';
import { getProjects, createProject } from './services/storageService';

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    // Load projects on mount
    const loadedProjects = getProjects();
    setProjects(loadedProjects);
  }, []);

  const handleCreateProject = (title: string) => {
    const newProject = createProject(title);
    setProjects([...projects, newProject]);
    setCurrentProject(newProject);
    setCurrentView(ViewMode.SETTINGS);
    setIsCreateModalOpen(false);
  };

  const handleProjectUpdate = (updatedProject: Project) => {
    setCurrentProject(updatedProject);
    const updatedList = projects.map(p => p.id === updatedProject.id ? updatedProject : p);
    setProjects(updatedList);
  };

  const handleExitProject = () => {
      setCurrentProject(null);
      setCurrentView(ViewMode.DASHBOARD);
  };

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 overflow-hidden font-sans">
      <CreateProjectModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onCreate={handleCreateProject} 
      />

      {!currentProject ? (
        <div className="w-full h-full overflow-y-auto">
            <ProjectSelector 
                projects={projects} 
                onSelect={(p) => { setCurrentProject(p); setCurrentView(ViewMode.DASHBOARD); }}
                onCreate={() => setIsCreateModalOpen(true)}
            />
        </div>
      ) : (
        <>
          <Sidebar 
            currentView={currentView}
            onViewChange={setCurrentView}
            currentProject={currentProject}
            onExitProject={handleExitProject}
          />
          
          <main className="flex-1 overflow-hidden relative bg-gray-950">
            {currentView === ViewMode.DASHBOARD && <Dashboard project={currentProject} />}
            {currentView === ViewMode.WORLD_BIBLE && <WorldBibleEditor project={currentProject} onUpdate={handleProjectUpdate} />}
            {currentView === ViewMode.WRITER && <Writer project={currentProject} onUpdate={handleProjectUpdate} />}
            {currentView === ViewMode.SETTINGS && (
                <SettingsEditor 
                    project={currentProject} 
                    onUpdate={handleProjectUpdate} 
                    onRequestViewChange={setCurrentView}
                />
            )}
            {currentView === ViewMode.REFERENCES && <ReferenceManager project={currentProject} onUpdate={handleProjectUpdate} />}
          </main>
        </>
      )}
    </div>
  );
}