
import React, { useState } from 'react';
import { Project, ReferenceItem } from '../types';
import { Button } from './Button';
import { addReference, deleteReference } from '../services/storageService';
import { Upload, Trash2, FileText } from 'lucide-react';

interface ReferenceManagerProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export const ReferenceManager: React.FC<ReferenceManagerProps> = ({ project, onUpdate }) => {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const text = await file.text();
    
    // In a real app, we might upload to server. Here we store text in local storage via project object.
    const newRef = addReference(project.id, file.name, text);
    
    if (newRef) {
        const updatedRefs = project.references ? [...project.references, newRef] : [newRef];
        onUpdate({ ...project, references: updatedRefs });
    }
    
    setIsUploading(false);
    // Reset input
    event.target.value = '';
  };

  const handleDelete = (refId: string) => {
      if (confirm("確定要刪除這份參考資料嗎？")) {
          deleteReference(project.id, refId);
          const updatedRefs = project.references.filter(r => r.id !== refId);
          onUpdate({ ...project, references: updatedRefs });
      }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
            <h2 className="text-3xl font-serif text-white mb-2">參考資料庫</h2>
            <p className="text-gray-400">上傳小說設定、歷史背景或靈感筆記，AI 將在寫作時參考這些內容。</p>
        </div>
        <div>
            <input 
                type="file" 
                id="ref-upload" 
                className="hidden" 
                accept=".txt,.md"
                onChange={handleFileUpload}
                disabled={isUploading}
            />
            <label htmlFor="ref-upload">
                <div className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md flex items-center cursor-pointer transition-colors">
                    <Upload size={16} className="mr-2" />
                    {isUploading ? "讀取中..." : "上傳文字檔 (.txt/.md)"}
                </div>
            </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {!project.references || project.references.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-800 rounded-lg text-gray-500">
                尚未上傳任何參考資料
            </div>
        ) : (
            project.references.map(ref => (
                <div key={ref.id} className="bg-gray-900 border border-gray-800 rounded-lg p-6 flex flex-col hover:border-indigo-500/50 transition-colors">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center text-indigo-400">
                            <FileText size={20} className="mr-2"/>
                            <h3 className="font-medium truncate max-w-[180px]" title={ref.title}>{ref.title}</h3>
                        </div>
                        <button onClick={() => handleDelete(ref.id)} className="text-gray-600 hover:text-red-400">
                            <Trash2 size={16} />
                        </button>
                    </div>
                    <div className="flex-1 bg-gray-950 p-3 rounded text-xs text-gray-500 font-mono overflow-hidden relative">
                        {ref.content.slice(0, 150)}...
                        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-gray-950 to-transparent"></div>
                    </div>
                    <div className="mt-4 text-xs text-gray-600 text-right">
                        {ref.content.length} 字元
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};
