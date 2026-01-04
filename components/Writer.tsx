import React, { useState, useRef } from 'react';
import { Project, Message } from '../types';
import { Button } from './Button';
import { generateChapterVariations, judgeChapterVariations, summarizeText, checkConsistency, AIProvider } from '../services/ollamaService';
import { addDraft, updateProjectFile } from '../services/storageService';
import { Send, Save, RefreshCw, Book, AlertTriangle, CheckCircle, Eye, X, Database, FileText, ChevronDown, Sparkles, Tag, Cloud, Server, Zap, ThumbsUp, Scale } from 'lucide-react';

const STORY_TAGS = {
    "衝突戰鬥": ["宿敵對決", "絕境突圍", "單騎救主", "背水一戰", "以弱勝強", "BOSS戰"],
    "情感互動": ["久別重逢", "誤會冰釋", "酒後吐真言", "共同冒險", "生死與共", "告白"],
    "懸疑反轉": ["兇手是身邊人", "記憶造假", "身份揭秘", "全員惡人", "時間循環", "幕後黑手現身"],
    "日常演繹": ["慶功宴", "校園生活", "打工經歷", "購物逛街", "海邊度假", "深夜談心"],
    "高潮轉折": ["力量覺醒", "獲得神器", "突破境界", "世界觀崩塌", "犧牲", "背叛"]
};

interface WriterProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export const Writer: React.FC<WriterProps> = ({ project, onUpdate }) => {
  // --- Core State ---
  const [instruction, setInstruction] = useState('');
  const [currentDraft, setCurrentDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const draftEndRef = useRef<HTMLDivElement>(null);

  // --- New Generation Flow State ---
  const [isGenerating, setIsGenerating] = useState(false);
  const [isJudging, setIsJudging] = useState(false);
  const [variations, setVariations] = useState<string[]>([]);
  const [judgement, setJudgement] = useState<{ justification: string; best_variation_index: number } | null>(null);

  // --- Other UI/Tool State ---
  const [consistencyReport, setConsistencyReport] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [openSections, setOpenSections] = useState<{[key: string]: boolean}>({ "衝突戰鬥": true });
  const [aiProvider, setAiProvider] = useState<AIProvider>('local');
  const [isMockMode, setIsMockMode] = useState(false);

  // --- Logic: Smart Generation ---
  const handleGenerate = async () => {
    if (!instruction.trim() && selectedTags.length === 0) return;

    setIsGenerating(true);
    setJudgement(null);
    setVariations([]);
    setConsistencyReport(null);

    const fullPrompt = `${instruction}${selectedTags.length > 0 ? `\n\n【Include elements】: ${selectedTags.join('、')}` : ''}`;
    const userMsg: Message = { role: 'user', content: fullPrompt };
    setMessages(prev => [...prev, userMsg]);
    setInstruction('');
    setSelectedTags([]);

    try {
      // Step 1: Generate 3 Variations
      const variationResult = await generateChapterVariations(project, userMsg.content, aiProvider);
      setVariations(variationResult.variations);
      setIsMockMode(variationResult.isMock);
      setIsGenerating(false);

      // Step 2: Judge the best variation
      setIsJudging(true);
      const judgeResult = await judgeChapterVariations(project, userMsg.content, variationResult.variations, aiProvider);

      const judgeMsg: Message = {
        role: 'system',
        content: `**AI Editor's Choice (Variation ${judgeResult.best_variation_index + 1}):**\n*${judgeResult.justification}*`
      };
      setMessages(prev => [...prev, judgeMsg]);

      // Step 3: Update UI with the chosen result
      setJudgement({ justification: judgeResult.justification, best_variation_index: judgeResult.best_variation_index });
      setCurrentDraft(prev => `${prev ? `${prev}\n\n` : ''}${judgeResult.selected_variation}`);

      setTimeout(() => draftEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'system', content: 'An error occurred during generation. Is the backend running?' }]);
    } finally {
      setIsGenerating(false);
      setIsJudging(false);
    }
  };

  // --- Logic: Other Tools ---
  const handleCheckConsistency = async () => {
    if (!currentDraft.trim()) return;
    setIsChecking(true);
    try {
      const report = await checkConsistency(currentDraft, project.summary, project.config.model);
      setConsistencyReport(report);
    } catch (e) {
      setConsistencyReport("Failed to check consistency.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!currentDraft) return;
    addDraft(project.id, currentDraft);
    if (confirm('Draft saved. Automatically summarize and update memory?')) {
      const summary = await summarizeText(currentDraft, project.config.model);
      const newSummary = `${project.summary}\n\n## [${new Date().toLocaleString()}] Update\n${summary}`;
      updateProjectFile(project.id, 'summary', newSummary);
      onUpdate({ ...project, summary: newSummary, drafts: [...project.drafts, { id: Date.now().toString(), timestamp: new Date().toISOString(), content: currentDraft }] });
      setCurrentDraft('');
      setConsistencyReport(null);
      alert('Memory updated!');
    } else {
      onUpdate({ ...project, drafts: [...project.drafts, { id: Date.now().toString(), timestamp: new Date().toISOString(), content: currentDraft }] });
    }
  };

  // --- UI Helpers ---
  const toggleSection = (section: string) => setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  const toggleTag = (tag: string) => setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);

  const isLoading = isGenerating || isJudging;

  return (
    <div className="flex h-full bg-gray-950">
      {/* Context Modal */}
      {showContext && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-700 rounded-lg w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-850 rounded-t-lg">
                    <h3 className="text-lg font-bold text-white flex items-center"><Eye size={20} className="mr-2 text-indigo-400"/> AI's Current Context</h3>
                    <button onClick={() => setShowContext(false)} className="text-gray-400 hover:text-white"><X size={20}/></button>
                </div>
                <div className="p-6 overflow-y-auto space-y-6 font-sans">
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-indigo-400 font-bold mb-2 flex items-center"><Database size={14} className="mr-1"/> Core Settings</h4>
                        <div className="bg-gray-950 p-3 rounded text-sm text-gray-300 border border-gray-800">
                            <p><span className="text-gray-500">Title: </span>{project.config.title}</p>
                            <p><span className="text-gray-500">Style: </span>{project.config.writing_style || "Not set"}</p>
                            <p><span className="text-gray-500">Tone: </span>{project.config.tone}</p>
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-2 flex items-center"><RefreshCw size={14} className="mr-1"/> Long-Term Memory (Summary)</h4>
                        <div className="bg-gray-950 p-3 rounded text-sm text-gray-300 border border-gray-800 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                           {project.summary.length > 500 ? `...${project.summary.slice(-500)}` : project.summary}
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Left Panel */}
      <div className="w-1/3 border-r border-gray-800 flex flex-col bg-gray-900">
        <div className="p-4 border-b border-gray-800 font-semibold text-gray-300 flex items-center justify-between">
          <div className="flex items-center"><RefreshCw size={16} className="mr-2"/> Instruction</div>
          <div className="flex space-x-2">
            <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-700">
              <button onClick={() => setAiProvider('local')} className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${aiProvider === 'local' ? 'bg-gray-700 text-emerald-400' : 'text-gray-400'}`}><Server size={14} className="mr-1.5" />Local</button>
              <button onClick={() => setAiProvider('gemini')} className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${aiProvider === 'gemini' ? 'bg-indigo-900/50 text-indigo-300' : 'text-gray-400'}`}><Cloud size={14} className="mr-1.5" />Gemini</button>
            </div>
            <button onClick={() => setShowTemplates(!showTemplates)} className={`text-xs px-2 py-1 rounded flex items-center border ${showTemplates ? 'bg-indigo-600 text-white' : 'bg-gray-800'}`}><Sparkles size={12} className="mr-1"/> Templates</button>
            <button onClick={() => setShowContext(true)} className="text-xs bg-gray-800 px-2 py-1 rounded flex items-center border border-gray-700"><Eye size={12} /></button>
          </div>
        </div>

        {showTemplates && (
          <div className="border-b border-gray-800 bg-gray-900/50 max-h-[40vh] overflow-y-auto p-3">
             {Object.entries(STORY_TAGS).map(([category, tags]) => (
                <div key={category} className="mb-2 border border-gray-800 rounded-lg">
                  <div className="bg-gray-900 p-2 cursor-pointer" onClick={() => toggleSection(category)}><span className="text-xs font-bold text-gray-300">{category}</span></div>
                  {openSections[category] && <div className="p-2 flex flex-wrap gap-1.5 border-t border-gray-800">{tags.map(tag => <button key={tag} onClick={() => toggleTag(tag)} className={`text-[10px] px-2 py-1 rounded border ${selectedTags.includes(tag) ? 'bg-pink-600' : 'bg-gray-900'}`}>{tag}</button>)}</div>}
                </div>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans bg-gray-900">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[90%] rounded-lg p-3 text-sm ${m.role === 'user' ? 'bg-indigo-900/50' : m.role === 'system' ? 'bg-yellow-900/20 border border-yellow-700/50 text-yellow-200' : 'bg-gray-800'}`}>{m.content}</div>
            </div>
          ))}
          {isGenerating && <div className="flex items-center text-gray-500"><RefreshCw size={12} className="animate-spin mr-2"/> Generating 3 variations...</div>}
          {isJudging && <div className="flex items-center text-gray-500"><Scale size={12} className="animate-pulse mr-2"/> AI Editor is reviewing options...</div>}
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-900">
          {selectedTags.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{selectedTags.map(tag => <span key={tag} className="text-[10px] bg-pink-900/40 text-pink-300 px-2 py-0.5 rounded">{tag} <button onClick={() => toggleTag(tag)}><X size={10}/></button></span>)}</div>}
          <div className="relative">
            <textarea className="w-full bg-gray-950 rounded p-3 pr-10 text-sm border border-gray-800 resize-none h-24" placeholder="Describe the next scene..." value={instruction} onChange={(e) => setInstruction(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); } }}/>
            <button onClick={handleGenerate} disabled={isLoading || (!instruction.trim() && selectedTags.length === 0)} className="absolute bottom-3 right-3 text-indigo-400 disabled:opacity-30"><Send size={18} /></button>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col bg-gray-950">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900">
           <div className="flex items-center text-gray-300"><Book size={18} className="mr-2"/><span className="font-serif font-bold">Current Draft</span></div>
           <div className="flex space-x-2">
              <Button onClick={handleCheckConsistency} disabled={!currentDraft || isChecking} size="sm" variant="secondary">{isChecking ? "Checking..." : "Consistency Check"}</Button>
              <Button onClick={handleSaveDraft} disabled={!currentDraft || isLoading} size="sm"><Save size={16} className="mr-2" /> Save & Update Memory</Button>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full">
            {consistencyReport && <div className="mb-6 p-4 bg-yellow-900/20 border rounded-lg text-sm"><h4 className="font-bold flex items-center mb-2"><AlertTriangle size={16} className="mr-2"/> Consistency Report</h4>{consistencyReport}</div>}
            {isLoading && !currentDraft && <div className="text-center text-gray-600 mt-20"><Sparkles size={40} className="mx-auto animate-pulse" /><p className="mt-4">Waiting for AI generated content...</p></div>}
            <textarea className="w-full h-full bg-transparent text-gray-200 font-serif text-lg leading-loose outline-none resize-none" value={currentDraft} onChange={(e) => setCurrentDraft(e.target.value)} placeholder="Generated content will appear here..."/>
            <div ref={draftEndRef} />
        </div>
      </div>
    </div>
  );
};