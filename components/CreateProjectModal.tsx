import React, { useState } from 'react';
import { Button } from './Button';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({ isOpen, onClose, onCreate }) => {
  const [title, setTitle] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onCreate(title);
      setTitle('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl">
        <h3 className="text-xl font-serif font-bold text-white mb-4">建立新專案</h3>
        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label htmlFor="project-title" className="block text-sm font-medium text-gray-400 mb-2">
              專案標題
            </label>
            <input
              id="project-title"
              autoFocus
              type="text"
              className="w-full bg-gray-950 border border-gray-800 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="例如：最後的星艦"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="flex justify-end space-x-3">
            <Button type="button" variant="ghost" onClick={onClose}>取消</Button>
            <Button type="submit" disabled={!title.trim()}>建立</Button>
          </div>
        </form>
      </div>
    </div>
  );
};