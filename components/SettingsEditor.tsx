import React, { useState, useEffect } from 'react';
import { Project, ProjectConfig, ViewMode } from '../types';
import { Button } from './Button';
import { updateProjectConfig } from '../services/storageService';
import { refineStyle, fetchAvailableModels } from '../services/ollamaService';
import { Save, Sparkles, Loader2, Edit3, MessageSquarePlus, RefreshCw, Cpu } from 'lucide-react';

interface SettingsEditorProps {
  project: Project;
  onUpdate: (project: Project) => void;
  onRequestViewChange?: (view: ViewMode) => void;
}

export const SettingsEditor: React.FC<SettingsEditorProps> = ({ project, onUpdate, onRequestViewChange }) => {
  const [config, setConfig] = useState<ProjectConfig>(project.config);
  const [styleInstruction, setStyleInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  
  // Model selection state
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  useEffect(() => {
    setConfig(project.config);
    setStyleInstruction('');
    loadModels();
  }, [project.id]); 

  const loadModels = async () => {
    setIsLoadingModels(true);
    const models = await fetchAvailableModels();
    setAvailableModels(models);
    setIsLoadingModels(false);
  };

  const handleChange = (field: keyof ProjectConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    updateProjectConfig(project.id, config);
    onUpdate({ ...project, config });
    alert('設定已成功更新。AI 將在下次寫作時應用新的設定。');
  };

  const handleAiRefine = async () => {
    // If instruction is empty, try to use the existing style content as the "rough idea"
    const input = styleInstruction.trim() || config.writing_style;
    
    if (!input.trim()) {
        alert("請先輸入一些簡單的想法，AI 才能幫您潤飾。");
        return;
    }
    
    setIsRefining(true);
    try {
        // FIX: Pass the currently selected model from config
        const refined = await refineStyle(input, config.model || 'llama3');
        setConfig(prev => ({ ...prev, writing_style: refined }));
        setStyleInstruction(''); // Clear instruction after success
    } catch (e) {
        alert("AI 服務連線失敗");
    } finally {
        setIsRefining(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto overflow-y-auto h-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-serif font-bold text-white tracking-wide">專案設定</h2>
        <div className="flex space-x-3">
            {onRequestViewChange && (
                <Button variant="secondary" onClick={() => onRequestViewChange(ViewMode.WRITER)}>
                    <Edit3 size={16} className="mr-2"/> 開始寫作
                </Button>
            )}
            <Button onClick={handleSave}>
            <Save size={16} className="mr-2" /> 儲存設定
            </Button>
        </div>
      </div>

      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 space-y-6 shadow-lg">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">專案標題</label>
          <input
            type="text"
            value={config.title}
            onChange={(e) => handleChange('title', e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Genre */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">類型 (Genre)</label>
            <input
              type="text"
              value={config.genre}
              onChange={(e) => handleChange('genre', e.target.value)}
              className="w-full bg-gray-950 border border-gray-800 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              placeholder="例如：賽博龐克、奇幻、懸疑..."
            />
          </div>

          {/* Model Selection (Upgraded) */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center justify-between">
                <span>模型 (Ollama)</span>
                <button 
                    onClick={loadModels} 
                    className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center"
                    title="重新整理模型列表"
                >
                    <RefreshCw size={12} className={`mr-1 ${isLoadingModels ? 'animate-spin' : ''}`}/>
                    重整
                </button>
            </label>
            <div className="relative">
                <select
                    value={config.model}
                    onChange={(e) => handleChange('model', e.target.value)}
                    disabled={isLoadingModels}
                    className="w-full bg-gray-950 border border-gray-800 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none font-mono transition-all appearance-none"
                >
                    <option value="" disabled>請選擇模型...</option>
                    {availableModels.map(model => (
                        <option key={model} value={model}>{model}</option>
                    ))}
                    {!availableModels.includes(config.model) && config.model && (
                        <option value={config.model}>{config.model} (目前設定)</option>
                    )}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-500">
                    <Cpu size={16} />
                </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
                {isLoadingModels ? "正在掃描本地 Ollama 模型..." : "從下拉選單中選擇您已安裝的模型。"}
            </p>
          </div>
        </div>

        {/* Tone */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">基調與氛圍 (Tone)</label>
          <input
            type="text"
            value={config.tone}
            onChange={(e) => handleChange('tone', e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 rounded-md px-4 py-2 text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            placeholder="例如：黑暗、嚴肅、幽默、史詩..."
          />
        </div>

        {/* Writing Style */}
        <div className="border-t border-gray-800 pt-6">
          <label className="block text-base font-medium text-white mb-2">寫作風格與視角</label>
          <p className="text-sm text-gray-400 mb-4">此設定將直接影響 AI 生成小說時的修辭、節奏與敘事觀點。</p>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input for Idea */}
            <div className="space-y-2">
                <div className="flex items-center text-sm font-medium text-indigo-400">
                    <MessageSquarePlus size={16} className="mr-2"/> 告訴 AI 您的期望
                </div>
                <textarea
                    value={styleInstruction}
                    onChange={(e) => setStyleInstruction(e.target.value)}
                    rows={8}
                    className="w-full bg-gray-950 border border-gray-700 rounded-md px-4 py-3 text-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder-gray-600 text-sm"
                    placeholder="例如：我希望風格像村上春樹，充滿孤獨感，多用隱喻，並且要用第一人稱敘事..."
                />
                <Button 
                    onClick={handleAiRefine}
                    disabled={isRefining}
                    className="w-full"
                    variant="secondary"
                    size="sm"
                >
                    {isRefining ? <Loader2 size={14} className="animate-spin mr-1"/> : <Sparkles size={14} className="mr-1"/>}
                    讓 AI 生成/潤飾風格設定
                </Button>
            </div>

            {/* Result Area */}
            <div className="space-y-2">
                <div className="flex items-center text-sm font-medium text-emerald-400">
                    <Edit3 size={16} className="mr-2"/> 最終設定 (System Prompt)
                </div>
                <textarea
                    value={config.writing_style}
                    onChange={(e) => handleChange('writing_style', e.target.value)}
                    rows={8}
                    className="w-full bg-gray-950 border border-emerald-900/50 rounded-md px-4 py-3 text-emerald-100 focus:ring-2 focus:ring-emerald-500 outline-none resize-none leading-relaxed text-sm"
                    placeholder="AI 生成的詳細風格指導將會顯示在這裡..."
                />
                 <p className="text-xs text-gray-500">
                    您可以手動修改上方的最終設定。這段文字會直接被送進 AI 的系統提示詞中。
                </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};