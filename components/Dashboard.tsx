import React from 'react';
import { Project } from '../types';
import { FileText, Clock, Database } from 'lucide-react';

interface DashboardProps {
  project: Project;
}

export const Dashboard: React.FC<DashboardProps> = ({ project }) => {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h2 className="text-3xl font-serif text-white mb-6">總覽: {project.config.title}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card title="草稿總數" value={project.drafts.length.toString()} icon={<FileText className="text-indigo-500"/>} />
        <Card title="記憶庫大小" value={`${project.summary.length} 字元`} icon={<Database className="text-emerald-500"/>} />
        <Card title="最後更新" value={new Date().toLocaleDateString()} icon={<Clock className="text-orange-500"/>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h3 className="text-xl font-medium text-white mb-4">專案設定</h3>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <dt className="text-sm font-medium text-gray-500">類型 (Genre)</dt>
              <dd className="mt-1 text-sm text-gray-200">{project.config.genre}</dd>
            </div>
            <div className="sm:col-span-1">
              <dt className="text-sm font-medium text-gray-500">基調 (Tone)</dt>
              <dd className="mt-1 text-sm text-gray-200">{project.config.tone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500">寫作風格 (Style)</dt>
              <dd className="mt-1 text-sm text-gray-200">{project.config.writing_style}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500">使用模型 (Model)</dt>
              <dd className="mt-1 text-sm text-gray-200 font-mono bg-gray-800 p-1 rounded inline-block">{project.config.model}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h3 className="text-xl font-medium text-white mb-4">記憶庫預覽</h3>
          <div className="h-48 overflow-y-auto text-sm text-gray-400 font-mono bg-gray-950 p-4 rounded border border-gray-800 whitespace-pre-wrap">
            {project.summary}
          </div>
        </div>
      </div>
    </div>
  );
};

const Card = ({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) => (
  <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 flex items-center">
    <div className="p-3 rounded-full bg-gray-800 mr-4">
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  </div>
);