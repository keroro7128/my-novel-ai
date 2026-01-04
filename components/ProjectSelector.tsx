
import React from 'react';
import { Project } from '../types';
import { Plus, BookOpen, Clock } from 'lucide-react';

interface ProjectSelectorProps {
  projects: Project[];
  onSelect: (project: Project) => void;
  onCreate: () => void;
}

export const ProjectSelector: React.FC<ProjectSelectorProps> = ({ projects, onSelect, onCreate }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-950 p-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-serif font-bold text-white mb-4">Local Novel Architect</h1>
        <p className="text-gray-400 max-w-md mx-auto">
          請選擇一個宇宙以開始創作。每個專案都是獨立的，確保您的世界觀與記憶不會混淆。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-5xl">
        {/* Create New Card */}
        <button 
          onClick={onCreate}
          className="group flex flex-col items-center justify-center h-48 bg-gray-900/50 border-2 border-dashed border-gray-800 rounded-xl hover:border-indigo-500 hover:bg-gray-900 transition-all duration-300"
        >
          <div className="p-4 bg-gray-800 rounded-full mb-4 group-hover:bg-indigo-600 transition-colors">
            <Plus className="text-gray-400 group-hover:text-white" size={32} />
          </div>
          <span className="text-gray-400 group-hover:text-white font-medium">建立新專案</span>
        </button>

        {/* Existing Projects */}
        {projects.map((project) => (
          <div 
            key={project.id}
            onClick={() => onSelect(project)}
            className="group relative bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-900/20 transition-all duration-300 cursor-pointer overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <BookOpen size={64} />
            </div>
            
            <h3 className="text-xl font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors truncate">
              {project.config.title}
            </h3>
            
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs px-2 py-1 rounded-full bg-indigo-900/30 text-indigo-300 border border-indigo-900/50">
                {project.config.genre}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-gray-800 text-gray-400 border border-gray-700">
                {project.config.model}
              </span>
            </div>

            <p className="text-sm text-gray-500 line-clamp-2 mb-4 h-10">
              {project.config.writing_style || "尚未設定寫作風格..."}
            </p>

            <div className="flex items-center text-xs text-gray-600 mt-auto pt-4 border-t border-gray-800">
              <Clock size={12} className="mr-1" />
              最後編輯: {new Date().toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
