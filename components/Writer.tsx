import React, { useState, useRef, useEffect } from 'react';
import { Project, Message } from '../types';
import { Button } from './Button';
import { generateStory, summarizeText, checkConsistency, AIProvider } from '../services/ollamaService';
import { addDraft, updateProjectFile } from '../services/storageService';
import { Send, Save, RefreshCw, Book, AlertTriangle, CheckCircle, Eye, X, Database, FileText, ChevronDown, Sparkles, Tag, Cloud, Server, Zap } from 'lucide-react';

// ==========================================
// --- 1. 劇情/聊天模板數據 (100+ Prompts) ---
// ==========================================

const STORY_TAGS = {
    "衝突戰鬥": [
        "宿敵對決", "絕境突圍", "單騎救主", "背水一戰", "以弱勝強", "BOSS戰", "攻城戰", "遭遇伏擊", "同門相殘", "擂台比武",
        "巷戰", "空戰", "機甲對決", "魔法轟炸", "智鬥博弈", "談判破裂", "追逐戰", "斬首行動", "守護重要之人", "能力暴走"
    ],
    "情感互動": [
        "久別重逢", "誤會冰釋", "酒後吐真言", "共同冒險", "生死與共", "修羅場", "告白", "分手/決裂", "曖昧試探", "吃醋",
        "互相救贖", "師徒傳承", "家族親情", "跨種族之戀", "青梅竹馬", "歡喜冤家", "相愛相殺", "默默守護", "犧牲自己", "婚禮/葬禮"
    ],
    "懸疑反轉": [
        "兇手是身邊人", "記憶造假", "身份揭秘", "全員惡人", "時間循環", "敘述性詭計", "幕後黑手現身", "預言成真", "找到關鍵線索",
        "密室殺人", "間諜暴露", "信任崩塌", "局中局", "計中計", "歷史真相", "虛擬世界揭露", "第四面牆打破", "替身/克隆人"
    ],
    "日常演繹": [
        "慶功宴", "校園生活", "打工經歷", "購物逛街", "海邊度假", "溫泉旅行", "節日慶典", "烹飪料理", "訓練修行", "閒聊八卦",
        "寵物互動", "裝修據點", "迷路", "生病照顧", "遊戲對戰", "深夜談心", "修理裝備", "種田建設", "尋找食材"
    ],
    "高潮轉折": [
        "力量覺醒", "獲得神器", "突破境界", "領悟真理", "世界觀崩塌", "文明毀滅", "救世", "滅世", "成神", "犧牲",
        "背叛", "復仇成功", "真相大白", "傳送至新地圖", "開啟新篇章", "召喚舊日支配者", "啟動末日武器", "時間線重啟"
    ]
};

interface WriterProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

// ✅ 這裡改回了 Writer，解決黑屏問題
export const Writer: React.FC<WriterProps> = ({ project, onUpdate }) => {
  // --- Core State ---
  const [instruction, setInstruction] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentDraft, setCurrentDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [consistencyReport, setConsistencyReport] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const draftEndRef = useRef<HTMLDivElement>(null);

  // --- Template State (New) ---
  const [showTemplates, setShowTemplates] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [openSections, setOpenSections] = useState<{[key: string]: boolean}>({
      "衝突戰鬥": true, "情感互動": false, "懸疑反轉": false, "日常演繹": false, "高潮轉折": false
  });

  // 新增：AI 提供者狀態 (預設為 local)
  const [aiProvider, setAiProvider] = useState<AIProvider>('local');
  const [isMockMode, setIsMockMode] = useState(false);

  // --- Logic: Generate ---
  const handleGenerate = async () => {
    if (!instruction.trim() && selectedTags.length === 0) return;
    
    setIsGenerating(true);
    setConsistencyReport(null);

    // 組合 Prompt：指令 + 選中的標籤
    let fullPrompt = instruction;
    if (selectedTags.length > 0) {
        fullPrompt += `\n\n【請在劇情中包含以下元素】：${selectedTags.join('、')}`;
    }

    const userMsg: Message = { role: 'user', content: fullPrompt };
    setMessages(prev => [...prev, userMsg]);
    setInstruction('');
    setSelectedTags([]); // 發送後清空標籤

    try {
      const result = await generateStory(project, userMsg.content, aiProvider);
      const aiMsg: Message = { role: 'assistant', content: result.text };
      setMessages(prev => [...prev, aiMsg]);
      setCurrentDraft(prev => prev + (prev ? '\n\n' : '') + result.text);
      setIsMockMode(result.isMock);

      setTimeout(() => {
          draftEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'system', content: '生成錯誤。後端服務是否已啟動？' }]);
    } finally {
      setIsGenerating(false);
    }
  };

  // --- Logic: Consistency Check ---
  const handleCheckConsistency = async () => {
    if (!currentDraft.trim()) return;
    setIsChecking(true);
    try {
        const report = await checkConsistency(currentDraft, project.summary, project.config.model);
        setConsistencyReport(report);
    } catch (e) {
        setConsistencyReport("檢查失敗，請稍後再試。");
    } finally {
        setIsChecking(false);
    }
  };

  // --- Logic: Save ---
  const handleSaveDraft = async () => {
    if (!currentDraft) return;
    
    addDraft(project.id, currentDraft);
    
    if (confirm('草稿已儲存。是否自動總結並更新記憶庫？')) {
        const summary = await summarizeText(currentDraft, project.config.model);
        const newSummary = project.summary + `\n\n## [${new Date().toLocaleString()}] 進度更新\n${summary}`;
        updateProjectFile(project.id, 'summary', newSummary);
        onUpdate({ ...project, summary: newSummary, drafts: [...project.drafts, { id: Date.now().toString(), timestamp: new Date().toISOString(), content: currentDraft }] });
        setCurrentDraft(''); 
        setConsistencyReport(null);
        alert('記憶庫已更新！');
    } else {
        onUpdate({ ...project, drafts: [...project.drafts, { id: Date.now().toString(), timestamp: new Date().toISOString(), content: currentDraft }] });
    }
  };

  // --- Logic: Templates ---
  const toggleSection = (section: string) => setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  
  const toggleTag = (tag: string) => {
      if (selectedTags.includes(tag)) {
          setSelectedTags(selectedTags.filter(t => t !== tag));
      } else {
          setSelectedTags([...selectedTags, tag]);
      }
  };

  return (
    <div className="flex h-full bg-gray-950">
      {/* Context Modal (Overlay) */}
      {showContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-700 rounded-lg w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-850 rounded-t-lg">
                    <h3 className="text-lg font-bold text-white flex items-center">
                        <Eye size={20} className="mr-2 text-indigo-400"/> AI 當前視角 (Context Window)
                    </h3>
                    <button onClick={() => setShowContext(false)} className="text-gray-400 hover:text-white">
                        <X size={20}/>
                    </button>
                </div>
                <div className="p-6 overflow-y-auto space-y-6 font-sans">
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-indigo-400 font-bold mb-2 flex items-center">
                            <Database size={14} className="mr-1"/> 核心設定
                        </h4>
                        <div className="bg-gray-950 p-3 rounded text-sm text-gray-300 border border-gray-800">
                            <p><span className="text-gray-500">標題：</span>{project.config.title}</p>
                            <p><span className="text-gray-500">風格：</span>{project.config.writing_style || "未設定"}</p>
                            <p><span className="text-gray-500">基調：</span>{project.config.tone}</p>
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-2 flex items-center">
                            <RefreshCw size={14} className="mr-1"/> 長期記憶 (Memory)
                        </h4>
                        <div className="bg-gray-950 p-3 rounded text-sm text-gray-300 border border-gray-800 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                            {project.summary.length > 500 ? "..." + project.summary.slice(-500) : project.summary}
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-orange-400 font-bold mb-2 flex items-center">
                            <FileText size={14} className="mr-1"/> 參考資料
                        </h4>
                        <ul className="grid grid-cols-2 gap-2">
                            <li className="bg-gray-800 p-2 rounded text-xs text-gray-300 flex items-center"><span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span> 角色設定</li>
                            <li className="bg-gray-800 p-2 rounded text-xs text-gray-300 flex items-center"><span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span> 世界觀</li>
                            {project.references?.map(ref => (
                                <li key={ref.id} className="bg-gray-800 p-2 rounded text-xs text-gray-300 flex items-center truncate">
                                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span> {ref.title}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Left: Chat & Instruction & Templates */}
      <div className="w-1/3 border-r border-gray-800 flex flex-col bg-gray-900">
        <div className="p-4 border-b border-gray-800 font-semibold text-gray-300 flex items-center justify-between bg-gray-900">
            <div className="flex items-center">
                <RefreshCw size={16} className="mr-2"/> 指令 (Instruction)
            </div>
            <div className="flex space-x-2">
                {/* AI 模型切換器 */}
                <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-700 mr-2">
                    <button
                        onClick={() => setAiProvider('local')}
                        className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                            aiProvider === 'local'
                            ? 'bg-gray-700 text-emerald-400 shadow-sm border border-gray-600'
                            : 'text-gray-400 hover:text-gray-200'
                        }`}
                    >
                        <Server size={14} className="mr-1.5" />
                        本地模型
                    </button>

                    <button
                        onClick={() => setAiProvider('gemini')}
                        className={`flex items-center px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                            aiProvider === 'gemini'
                            ? 'bg-indigo-900/50 text-indigo-300 shadow-sm border border-indigo-500/50'
                            : 'text-gray-400 hover:text-gray-200'
                        }`}
                    >
                        <Cloud size={14} className="mr-1.5" />
                        Gemini Pro
                        {aiProvider === 'gemini' && <Zap size={10} className="ml-1 text-yellow-400 fill-yellow-400" />}
                    </button>
                </div>

                <button 
                    onClick={() => setShowTemplates(!showTemplates)}
                    className={`text-xs px-2 py-1 rounded flex items-center transition-colors border ${showTemplates ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white'}`}
                >
                    <Sparkles size={12} className="mr-1"/> {showTemplates ? '隱藏模板' : '劇情模板'}
                </button>
                <button 
                    onClick={() => setShowContext(true)}
                    className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2 py-1 rounded flex items-center transition-colors border border-gray-700"
                    title="查看 AI 上下文"
                >
                    <Eye size={12} />
                </button>
            </div>
        </div>

        {/* Templates Area (Collapsible) */}
        {showTemplates && (
            <div className="border-b border-gray-800 bg-gray-900/50 max-h-[40vh] overflow-y-auto custom-scrollbar p-3">
                <div className="space-y-3">
                    {Object.entries(STORY_TAGS).map(([category, tags]) => (
                        <div key={category} className="border border-gray-800 rounded-lg overflow-hidden bg-gray-950">
                            <div 
                                className="bg-gray-900 p-2 cursor-pointer flex justify-between items-center hover:bg-gray-850 transition-colors"
                                onClick={() => toggleSection(category)}
                            >
                                <span className="text-xs font-bold text-gray-300 flex items-center"><Tag size={10} className="mr-1 text-gray-500"/>{category}</span>
                                <ChevronDown size={12} className={`text-gray-500 transform transition-transform ${openSections[category] ? 'rotate-180' : ''}`}/>
                            </div>
                            
                            {openSections[category] && (
                                <div className="p-2 flex flex-wrap gap-1.5 border-t border-gray-800">
                                    {tags.map(tag => (
                                        <button
                                            key={tag}
                                            onClick={() => toggleTag(tag)}
                                            className={`text-[10px] px-2 py-1 rounded border transition-all ${
                                                selectedTags.includes(tag) 
                                                ? 'bg-pink-600 border-pink-500 text-white shadow-sm' 
                                                : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-500'
                                            }`}
                                        >
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans bg-gray-900">
          {messages.length === 0 && !isGenerating && (
              <div className="text-center text-gray-600 mt-10 text-sm">
                  <Sparkles size={32} className="mx-auto mb-2 opacity-30"/>
                  <p>輸入指令，或點選上方「劇情模板」開始創作。</p>
              </div>
          )}
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[90%] rounded-lg p-3 text-sm leading-relaxed ${
                m.role === 'user' 
                  ? 'bg-indigo-900/50 text-indigo-100 border border-indigo-500/30' 
                  : m.role === 'system' 
                    ? 'bg-red-900/30 text-red-200'
                    : 'bg-gray-800 text-gray-300 border border-gray-700'
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {isGenerating && (
             <div className="flex items-center text-gray-500 text-sm animate-pulse ml-2">
                <RefreshCw size={12} className="animate-spin mr-2"/> AI 正在寫作中...
             </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-800 bg-gray-900">
          {/* Selected Tags Chips */}
          {selectedTags.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1 max-h-16 overflow-y-auto custom-scrollbar">
                  {selectedTags.map(tag => (
                      <span key={tag} className="text-[10px] bg-pink-900/40 text-pink-300 px-2 py-0.5 rounded border border-pink-500/30 flex items-center animate-in fade-in zoom-in duration-200">
                          {tag} <button onClick={() => toggleTag(tag)} className="ml-1 hover:text-white"><X size={10}/></button>
                      </span>
                  ))}
              </div>
          )}
          
          <div className="relative">
            <textarea
              className="w-full bg-gray-950 text-gray-200 rounded-md p-3 pr-10 text-sm focus:ring-1 focus:ring-indigo-500 border border-gray-800 outline-none resize-none h-24 placeholder-gray-600"
              placeholder="描述接下來的劇情發展... (例如：巨龍甦醒了)"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleGenerate();
                  }
              }}
            />
            <button 
              onClick={handleGenerate}
              disabled={isGenerating || (!instruction.trim() && selectedTags.length === 0)}
              className="absolute bottom-3 right-3 text-indigo-400 hover:text-indigo-300 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Right: Draft Editor */}
      <div className="flex-1 flex flex-col bg-gray-950 relative">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900">
           <div className="flex items-center text-gray-300">
               <Book size={18} className="mr-2"/>
               <span className="font-serif font-bold">目前草稿</span>
           </div>
           <div className="flex space-x-2">
                <Button 
                    onClick={handleCheckConsistency} 
                    disabled={!currentDraft || isChecking} 
                    size="sm"
                    variant="secondary"
                >
                    {isChecking ? <AlertTriangle size={16} className="animate-pulse mr-2"/> : <CheckCircle size={16} className="mr-2"/>}
                    {isChecking ? "檢查中..." : "邏輯檢查"}
                </Button>
               <Button onClick={handleSaveDraft} disabled={!currentDraft} size="sm">
                   <Save size={16} className="mr-2" /> 存檔並更新記憶
               </Button>
           </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full custom-scrollbar">
            {consistencyReport && (
                <div className="mb-6 p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg text-yellow-200 text-sm whitespace-pre-wrap font-sans">
                    <h4 className="font-bold flex items-center mb-2 text-yellow-400"><AlertTriangle size={16} className="mr-2"/> 邏輯檢查報告</h4>
                    {consistencyReport}
                </div>
            )}
            <textarea
                className="w-full h-full bg-transparent text-gray-200 font-serif text-lg leading-loose outline-none resize-none placeholder-gray-800"
                value={currentDraft}
                onChange={(e) => setCurrentDraft(e.target.value)}
                placeholder="生成的內容將顯示於此。您也可以自由編輯..."
                style={{ fontFamily: '"Noto Serif TC", "Merriweather", serif' }}
            />
            <div ref={draftEndRef} />
        </div>
      </div>
    </div>
  );
};