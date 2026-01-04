
import React from 'react';
import { ViewMode, Project } from '../types';
import { BookOpen, Edit3, Settings, Database, ArrowLeft, FolderOpen } from 'lucide-react';

interface SidebarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  currentProject: Project;
  onExitProject: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  onViewChange, 
  currentProject, 
  onExitProject
}) => {
  return (
    <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-indigo-400 font-serif">LNA System</h1>
        <p className="text-xs text-gray-500 mt-1">本地 AI 小說創作系統</p>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-2">
        <div className="bg-gray-800 rounded p-3 mb-6 mx-2 border border-gray-700">
            <div className="text-xs text-gray-500 mb-1 uppercase">正在編輯</div>
            <div className="font-medium text-gray-200 truncate font-serif text-lg">{currentProject.config.title}</div>
            <div className="text-xs text-indigo-400 truncate mt-1">{currentProject.config.genre}</div>
        </div>
        
        <nav className="space-y-1">
            <NavItem 
            active={currentView === ViewMode.DASHBOARD} 
            onClick={() => onViewChange(ViewMode.DASHBOARD)} 
            icon={<Database size={18}/>} 
            label="儀表板" 
            />
            <NavItem 
            active={currentView === ViewMode.WRITER} 
            onClick={() => onViewChange(ViewMode.WRITER)} 
            icon={<Edit3 size={18}/>} 
            label="寫作 / 對話" 
            />
            <NavItem 
            active={currentView === ViewMode.WORLD_BIBLE} 
            onClick={() => onViewChange(ViewMode.WORLD_BIBLE)} 
            icon={<BookOpen size={18}/>} 
            label="世界觀設定" 
            />
            <NavItem 
            active={currentView === ViewMode.REFERENCES} 
            onClick={() => onViewChange(ViewMode.REFERENCES)} 
            icon={<FolderOpen size={18}/>} 
            label="參考資料庫" 
            />
            <NavItem 
            active={currentView === ViewMode.SETTINGS} 
            onClick={() => onViewChange(ViewMode.SETTINGS)} 
            icon={<Settings size={18}/>} 
            label="專案設定" 
            />
        </nav>
      </div>

      <div className="p-4 border-t border-gray-800">
        <button 
            onClick={onExitProject}
            className="w-full flex items-center justify-center px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-md transition-colors"
        >
            <ArrowLeft size={16} className="mr-2"/>
            返回專案大廳
        </button>
      </div>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center px-3 py-2.5 text-sm font-medium rounded-md group transition-colors ${
      active 
        ? 'bg-indigo-900/50 text-indigo-100' 
        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
    }`}
  >
    <div className={`${active ? 'text-indigo-400' : 'text-gray-500 group-hover:text-gray-300'} mr-3`}>
      {icon}
    </div>
    {label}
  </button>
);
