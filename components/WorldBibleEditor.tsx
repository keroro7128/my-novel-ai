import React, { useState, useEffect } from 'react';
import { Project, WorldStage } from '../types';
import { Button } from './Button';
import { updateProjectFile, updateWorldStages } from '../services/storageService';
import { assistWorldBuilding, assistWorldBuildingBatch, suggestCharacterGaps, suggestNextStage, analyzeRelationships, AIProvider } from '../services/ollamaService';
import { Sparkles, ArrowRight, X, Loader2, BookOpen, User, Plus, MapPin, CheckCircle2, AlertCircle, Share2, RefreshCw, FileText, Brain, ChevronDown, Zap, Tag, Users, Edit3, GitBranch, MessageSquare, History, Cloud, Server } from 'lucide-react';
import { ForceGraph } from './ForceGraph';

// ============================================================================
// --- 1. 原始角色模板數據 (Character Templates - Kept Intact) ---
// ============================================================================

const POSITIONS = [
    "男主角", "女主角", "第一反派", "幕後大BOSS", "最終反派", "反派小兵", "炮灰反派", "宿敵", 
    "導師/師傅", "啟蒙老師", "護道者", "老爺爺(金手指)", "知心好友", "死黨/損友", "青梅竹馬", 
    "紅顏知己", "未婚妻", "前女友", "暗戀對象", "競爭對手", "盟友", "忠誠部下", "背叛者", 
    "雙面間諜", "情報販子", "路人甲", "神秘客", "預言家", "守門人", "引路人", "犧牲者", 
    "搞笑擔當", "吐槽役", "吉祥物", "寵物/坐騎", "武器之靈", "系統精靈", "第二人格", 
    "前世身", "未來身", "分身", "傀儡", "被奪舍者", "穿越者前輩", "位面之子", "天選之子",
    "廢材流主角", "無敵流主角", "苟道流主角", "智謀型主角", "復仇者", "救世主", "滅世者",
    "觀察者", "記錄者", "流浪商人", "隱世高人", "掃地僧", "過客", "工具人"
];

const GENDERS = [
    "男性", "女性", "無性別", "雙性", "性別流動", "中性", "扶他", "機器人無性", "靈體無性", "植物性"
];

const UNIQUE_POSITIONS = ["男主角", "女主角", "幕後大BOSS", "最終反派", "位面之子", "天選之子"];

const ROLES = [
    // 現代/都市
    "大學生", "高中生", "社畜", "總裁", "秘書", "醫生", "護士", "律師", "警察", "偵探", "殺手", 
    "黑客", "工程師", "科學家", "偶像", "明星", "網紅", "作家", "畫家", "音樂家", "廚師", 
    "運動員", "電競選手", "主播", "保鏢", "司機", "快遞員", "外賣員", "保安", "清潔工", "流浪漢",
    // 奇幻/西幻
    "戰士", "法師", "牧師", "盜賊", "弓箭手", "騎士", "聖騎士", "德魯伊", "薩滿", "術士", 
    "死靈法師", "召喚師", "煉金術士", "吟遊詩人", "野蠻人", "武僧", "獵魔人", "吸血鬼獵人", 
    "龍騎士", "國王", "王后", "公主", "王子", "公爵", "領主", "奴隸", "角鬥士", "海盜",
    // 東方/修真
    "修仙者", "煉丹師", "煉器師", "陣法師", "符籙師", "馭獸師", "劍修", "體修", "魔修", "佛修", 
    "鬼修", "儒修", "散修", "宗門長老", "掌門", "峰主", "真傳弟子", "外門弟子", "雜役弟子", 
    "凡人皇帝", "錦衣衛", "刺客", "鏢師", "乞丐幫主", "道士", "和尚", "尼姑", "書生",
    // 科幻/未來
    "星際戰士", "機甲駕駛員", "艦長", "機械師", "基因戰士", "超能力者", "賽博格(改造人)", 
    "仿生人", "AI意識", "外星人", "拾荒者", "賞金獵人", "星際海盜", "殖民者", "變異體",
    // 特殊/其他
    "古神", "舊日支配者", "邪神眷屬", "惡魔", "天使", "精靈", "矮人", "獸人", "龍族", "亡靈", 
    "幽靈", "殭屍", "史萊姆", "哥布林", "世界樹", "地下城主", "時空管理局探員"
];

const PERSONALITIES = [
    "溫柔", "冷靜", "腹黑", "熱血", "傲嬌", "膽小", "瘋狂", "理智", "樂觀", "悲觀", 
    "正義", "邪惡", "慵懶", "神經質", "高冷", "活潑", "內向", "外向", "自卑", "自大", 
    "虛偽", "真誠", "狡猾", "憨厚", "暴躁", "隨和", "偏執", "單純", "複雜", "神秘", 
    "冷酷", "無情", "多情", "專一", "花心", "純情", "變態", "紳士", "優雅", "粗魯", 
    "幽默", "嚴肅", "呆萌", "精明", "貪財", "好色", "嗜殺", "聖母", "利己主義", "利他主義", 
    "完美主義", "強迫症", "潔癖", "話癆", "沉默寡言", "毒舌", "中二病", "社恐", "社牛", 
    "穩健(苟)", "莽撞", "謹慎", "多疑", "果斷", "優柔寡斷", "堅強", "脆弱", "敏感", "遲鈍", 
    "忠誠", "叛逆", "聽話", "任性", "獨立", "依賴", "控制欲強", "受虐狂", "施虐狂", 
    "樂子人", "虛無主義", "實用主義", "理想主義", "浪漫主義", "現實主義", "犬儒主義",
    "霸道", "溫順", "機智", "愚蠢", "勤奮", "懶惰", "節儉", "奢侈"
];

const TRAITS = [
    "雙重人格", "不死之身", "幸運EX", "厄運纏身", "失憶", "預知未來", "讀心術", "異色瞳", 
    "非人類", "被詛咒", "富可敵國", "擁有系統", "時空悖論", "重生者", "穿越者", "輪迴者", 
    "奪舍者", "長生不老", "返老還童", "性別轉換", "身體殘缺", "盲眼劍客", "獨臂", "坐輪椅", 
    "患有絕症", "天生廢脈", "天生神力", "過目不忘", "臉盲症", "路痴", "味覺喪失", "痛覺喪失", 
    "情感缺失", "絕對理智", "嗜睡", "暴食", "嗜血", "恐女症", "恐男症", "社交恐懼症", 
    "幽閉恐懼症", "深海恐懼症", "巨物恐懼症", "強迫症", "收集癖", "破壞欲", "潔癖", 
    "擁有隨身老爺爺", "體內封印怪物", "擁有異火", "擁有神器", "繼承億萬家產", "被退婚", 
    "全家被滅", "尋找親人", "復仇", "報恩", "尋找真理", "傳播信仰", "守護秘密", 
    "被通緝", "欠巨款", "契約奴隸", "魔武雙修", "全系法師", "無限藍條", "技能無冷卻", 
    "百分百空手接白刃", "言出法隨", "時間暫停", "空間跳躍", "隱身", "透視", "分身術", 
    "變身術", "召喚術", "魅惑術", "傀儡術", "煉金術", "鍛造術", "烹飪", "醫術", "黑客技術"
];

// ============================================================================
// --- 2. 新增：世界觀與劇情提示詞庫 (World & Story Templates - NEW) ---
// ============================================================================

const WORLD_TAGS = {
    "地理氣候": [
        "永夜之地", "永晝沙漠", "浮空島嶼", "海底都市", "地下迷宮", "機械廢土", "賽博龐克都市", "核爆輻射區", "原始叢林", "極寒凍土",
        "熔岩煉獄", "迷霧世界", "破碎虛空", "戴森球", "環形世界", "多重位面", "鏡像世界", "水晶礦脈", "菌類森林", "風暴海洋",
        "重力異常區", "時間流速異常區", "靈氣復甦之地", "魔法禁區", "神棄之地", "巨獸棲息地"
    ],
    "文明制度": [
        "封建帝國", "城邦聯盟", "神權統治", "部落議會", "星際聯邦", "企業巨頭統治", "AI獨裁", "無政府混亂", "末日生存", "烏托邦",
        "反烏托邦", "母系社會", "奴隸制", "種姓制度", "軍國主義", "學術至上", "海盜法則", "傭兵公會", "地下黑市", "宗教裁判所",
        "家族門閥", "學院派系", "傀儡政權", "流亡政府"
    ],
    "超凡體系": [
        "高魔世界", "低魔世界", "修真文明", "蒸汽龐克", "基因改造", "納米科技", "克蘇魯神話", "靈魂具象化", "卡牌戰鬥", "替身能力",
        "元素掌控", "煉金術", "符文科技", "古武氣功", "異能覺醒", "信仰成神", "召喚契約", "血統繼承", "機械飛昇", "意識上傳",
        "言靈", "詛咒", "蠱術", "機甲武裝"
    ],
    "歷史災變": [
        "大洪水", "隕石撞擊", "智械危機", "喪屍爆發", "外星入侵", "諸神黃昏", "魔氣入侵", "靈氣枯竭", "文明斷層", "大瘟疫",
        "冰河時期", "地磁翻轉", "維度崩塌", "太陽熄滅", "月球墜落", "時間回溯", "歷史被篡改", "全種族滅絕", "古文明復甦"
    ],
    "組織勢力": [
        "刺客聯盟", "鍊金協會", "魔法議會", "冒險者公會", "賞金獵人", "黑幫家族", "革命軍", "異端審判庭", "星際商會", "暗部",
        "守夜人", "驅魔人", "情報網", "殺手組織", "神秘教派", "科學院", "騎士團", "盜賊團", "跨國企業", "真理學會"
    ]
};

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

interface WorldBibleEditorProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export const WorldBibleEditor: React.FC<WorldBibleEditorProps> = ({ project, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'chars' | 'world' | 'graph'>('chars');
  const [content, setContent] = useState('');
  
  // AI Assistant State
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [aiInstruction, setAiInstruction] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiResult, setAiResult] = useState('');
  const [aiThinking, setAiThinking] = useState('');
  const [generatedContent, setGeneratedContent] = useState('');
  const [showThoughts, setShowThoughts] = useState(true);
  const [isMockMode, setIsMockMode] = useState(false);
  const [aiProvider, setAiProvider] = useState<AIProvider>('local'); 
  
  // --- Character Template State (Original) ---
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedPersonalities, setSelectedPersonalities] = useState<string[]>([]);
  const [selectedTraits, setSelectedTraits] = useState<string[]>([]);

  // Exclusion Lists (Original)
  const [excludedPositions, setExcludedPositions] = useState<string[]>([]);
  const [excludedGenders, setExcludedGenders] = useState<string[]>([]);
  const [excludedRoles, setExcludedRoles] = useState<string[]>([]);
  const [excludedPersonalities, setExcludedPersonalities] = useState<string[]>([]);
  const [excludedTraits, setExcludedTraits] = useState<string[]>([]);

  // --- World & Story Template State (NEW) ---
  const [selectedWorldTags, setSelectedWorldTags] = useState<string[]>([]);
  const [selectedStoryTags, setSelectedStoryTags] = useState<string[]>([]);

  const [showTemplates, setShowTemplates] = useState(true);
  const [generationCount, setGenerationCount] = useState(1); 
  
  // Collapsible sections state (Updated to include new sections)
  const [openSections, setOpenSections] = useState<{[key: string]: boolean}>({
      "定位": true, "性別": true, "身份": false, "性格": false, "特質": false,
      "地理氣候": true, "文明制度": false, "超凡體系": false, "歷史災變": false, "組織勢力": false,
      "衝突戰鬥": true, "情感互動": false, "懸疑反轉": false, "日常演繹": false, "高潮轉折": false
  });

  const [suggestions, setSuggestions] = useState<any[]>([]); 
  const [suggestionType, setSuggestionType] = useState<'text' | 'chars' | 'stages' | 'events'>('text');
  const [graphData, setGraphData] = useState<{nodes: string[], links: any[]}>({ nodes: [], links: [] });
  const [isGraphLoading, setIsGraphLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'chars') setContent(project.chars);
    if (activeTab === 'world') setContent(project.world);
    if (activeTab === 'graph') handleLoadGraph();
    
    // Reset AI state on tab change
    setAiResult('');
    setAiThinking('');
    setGeneratedContent('');
    setSuggestions([]);
    setAiInstruction(''); 
    // Clear selections to avoid confusion between modes
    clearSelections(); 
  }, [activeTab, project.id]);

  const handleSave = () => {
    if (activeTab === 'graph') return; 
    updateProjectFile(project.id, activeTab, content);
    onUpdate({ ...project, [activeTab]: content });
    alert('已儲存！');
  };

  // --- Helper: Tri-State Toggle (Updated to handle simple toggle for World tags) ---
  const toggleTagState = (
      item: string, 
      incList: string[], setInc: React.Dispatch<React.SetStateAction<string[]>>,
      excList?: string[], setExc?: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
      // For World/Story tags, we only have Include logic (simplification)
      if (!excList || !setExc) {
          if (incList.includes(item)) {
              setInc(incList.filter(i => i !== item));
          } else {
              setInc([...incList, item]);
          }
          return;
      }
      
      // For Char tags, we have Include/Exclude logic
      if (incList.includes(item)) {
          // Selected -> Excluded
          setInc(incList.filter(i => i !== item));
          setExc([...excList, item]);
      } else if (excList.includes(item)) {
          // Excluded -> Neutral
          setExc(excList.filter(i => i !== item));
      } else {
          // Neutral -> Selected
          setInc([...incList, item]);
      }
  };
  
  const toggleSection = (section: string) => {
      setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const clearSelections = () => {
      setSelectedPositions([]); setExcludedPositions([]);
      setSelectedGenders([]); setExcludedGenders([]);
      setSelectedRoles([]); setExcludedRoles([]);
      setSelectedPersonalities([]); setExcludedPersonalities([]);
      setSelectedTraits([]); setExcludedTraits([]);
      setSelectedWorldTags([]);
      setSelectedStoryTags([]);
  };

  const handleAppendContent = () => {
      if (!generatedContent) return;
      const newContent = content + "\n\n" + generatedContent;
      setContent(newContent);
      setGeneratedContent(''); 
      setAiResult("✅ 已成功加入到編輯器中！");
  };

  // ============================================================================
  // --- 3. 新功能：角色狀態同步 (Character Sync - NEW) ---
  // ============================================================================
  const handleSyncCharsWithWorld = async () => {
      if (!project.world || !project.chars) {
          alert("需要有世界觀與角色資料才能進行同步。");
          return;
      }
      if (!confirm("AI 將閱讀目前的世界觀進度，並更新所有角色的狀態（如年齡、受傷情況、心理變化）。這將覆蓋當前的角色列表。確定嗎？")) return;

      setIsGenerating(true);
      setAiResult("正在分析世界觀事件並更新角色狀態...");
      
      try {
          const prompt = `【任務目標】請根據目前的「世界觀/時間軸」進度，更新「角色列表」的狀態。\n\n` + 
                         `【世界觀/目前局勢】\n${project.world}\n\n` + 
                         `【原始角色列表】\n${project.chars}\n\n` + 
                         `【更新規則】\n` + 
                         `1. **時間流逝**：如果世界觀經過了長時間，請增加角色年齡，並描述外貌變化。\n` + 
                         `2. **事件影響**：如果發生了戰爭、災難，請更新角色的身體狀態（如傷疤、殘疾）或心理狀態（如PTSD、性格變黑化）。\n` + 
                         `3. **關係變化**：根據陣營變動，更新角色之間的關係（如反目成仇、結盟）。\n` + 
                         `4. **輸出格式**：請輸出完整的、更新後的角色列表，保持原有格式，不要遺漏任何主要角色。`;

          const result = await assistWorldBuilding(project, 'chars', prompt, aiProvider);
          setContent(result.text);
          setIsMockMode(result.isMock);
          setAiResult("✅ 角色狀態已根據劇情更新！");
      } catch (e) {
          setAiResult("更新失敗。");
      } finally {
          setIsGenerating(false);
      }
  };

  // ============================================================================
  // --- 4. 核心 AI 生成邏輯 (包含角色多樣性與環境模板) ---
  // ============================================================================
  const handleManualAiGenerate = async () => {
      const isCharMode = activeTab === 'chars';
      const hasSelections = selectedRoles.length > 0 || selectedPersonalities.length > 0 || selectedTraits.length > 0 || selectedPositions.length > 0 || selectedGenders.length > 0 || selectedWorldTags.length > 0 || selectedStoryTags.length > 0;
      
      if (!aiInstruction.trim() && !hasSelections && isCharMode && generationCount === 1) {
          alert("請輸入指令或選擇/排除至少一個標籤模板。");
          return;
      }

      setIsGenerating(true);
      setAiResult("");
      setAiThinking("");
      setGeneratedContent("");
      setSuggestions([]); 
      
      try {
          let prompt = "";
          let instructionText = aiInstruction.trim();

          // 🛑 分支 A: 環境/劇情模式 (World Mode)
          if (!isCharMode) {
              prompt += `【任務目標】請協助構建世界觀、環境描述或推進劇情。\n`;
              prompt += `【用戶指令】${instructionText || "請隨機擴寫一段設定或劇情。"} \n\n`;
              
              if (content.trim()) {
                  prompt += `【已知設定 (Context)】\n${content.trim()}\n\n`;
              }

              // Inject World/Story Tags
              if (selectedWorldTags.length > 0) prompt += `【指定環境元素】${selectedWorldTags.join(', ')}\n`;
              if (selectedStoryTags.length > 0) prompt += `【指定劇情元素】${selectedStoryTags.join(', ')}\n`;

              prompt += `⚠️ **創作規則**：\n1. 請確保新內容與已知設定邏輯一致。\n2. 若是劇情，請包含衝突與轉折。\n3. 若是設定，請豐富細節。\n`;
              
              if (showThoughts) {
                  prompt += "\n\n【思考過程】請先用繁體中文在 <thinking>...</thinking> 標籤中解釋設計邏輯。";
              }
          } 
          // 🛑 分支 B: 角色模式 (Character Mode)
          else {
              // Dynamic randomness
              let dynamicInstruction = instructionText;
              if (generationCount > 1 && selectedRoles.length === 0) {
                  const shuffledRoles = [...ROLES].sort(() => 0.5 - Math.random()).slice(0, 3);
                  dynamicInstruction += ` (建議包含：${shuffledRoles.join('、')} 等多樣化身份)`;
              }

              if (generationCount > 1) {
                  prompt += `【任務目標】請批量生成 **${generationCount}** 個全新的角色。\n`;
              } else {
                  prompt += `【任務目標】請生成 1 個全新的角色。\n`;
              }

              if (content.trim()) { 
                  prompt += `【已存在角色 (Context)】\n${content.trim()}\n\n`;
                  if (generationCount > 1) prompt += `⚠️ **排重指令**：新角色必須與 Context 中的人**截然不同**。\n`;
              }
              
              if (dynamicInstruction) prompt += `【用戶額外指令】${dynamicInstruction}\n`;
          
              // Inject Char Tags
              if (selectedPositions.length > 0) prompt += `【指定定位】${selectedPositions.join(', ')}\n`;
              if (selectedGenders.length > 0) prompt += `【指定性別】${selectedGenders.join(', ')}\n`;
              if (generationCount > 1) {
                  if (selectedRoles.length > 0) prompt += `【建議職業池】${selectedRoles.join(', ')}\n`;
                  if (selectedPersonalities.length > 0) prompt += `【建議性格池】${selectedPersonalities.join(', ')}\n`;
                  if (selectedTraits.length > 0) prompt += `【建議特質池】${selectedTraits.join(', ')}\n`;
              } else {
                  if (selectedRoles.length > 0) prompt += `【指定職業】${selectedRoles.join(', ')}\n`;
                  if (selectedPersonalities.length > 0) prompt += `【指定性格】${selectedPersonalities.join(', ')}\n`;
                  if (selectedTraits.length > 0) prompt += `【指定特質】${selectedTraits.join(', ')}\n`;
              }

              // Exclusions (Full Logic)
              let exclusions = [];
              if (excludedPositions.length > 0) exclusions.push(`定位: ${excludedPositions.join(', ')}`);
              if (excludedGenders.length > 0) exclusions.push(`性別: ${excludedGenders.join(', ')}`);
              if (excludedRoles.length > 0) exclusions.push(`身份: ${excludedRoles.join(', ')}`);
              if (excludedPersonalities.length > 0) exclusions.push(`性格: ${excludedPersonalities.join(', ')}`);
              if (excludedTraits.length > 0) exclusions.push(`特質: ${excludedTraits.join(', ')}`);

              if (exclusions.length > 0) prompt += `\n⛔【禁止項目】\n${exclusions.join('\n')}\n`;

              // Diversity Rules (Strict)
              if (generationCount > 1 && !aiInstruction.includes("系統") && !selectedTraits.includes("擁有系統")) {
                  prompt += `\n⚠️⚠️ **多樣性規則** ⚠️⚠️\n1. 嚴禁全員擁有「系統/金手指」。\n2. 最多 1 人有外掛。\n3. 80% 角色應為依靠自身的原住民。\n`;
              }
              
              if (generationCount > 1 || (selectedPositions.length === 0 && selectedRoles.length === 0)) {
                  const excluded = UNIQUE_POSITIONS.filter(p => !selectedPositions.includes(p)).join("、");
                  prompt += `【自動避開建議】除非指令中明確要求，否則請**不要**生成以下唯一性角色：${excluded}。\n`;
              }

              prompt += `\n【格式】請用 --- 分隔每個角色。\n`;
              if (showThoughts) prompt += "\n\n【思考過程】<thinking>解釋如何確保差異化</thinking>";
          }

          // Call API
          const apiResult = (generationCount > 1 && isCharMode)
            ? await assistWorldBuildingBatch(project, activeTab as 'chars' | 'world', prompt, aiProvider)
            : await assistWorldBuilding(project, activeTab as 'chars' | 'world', prompt, aiProvider);

          setIsMockMode(apiResult.isMock);
          let finalContent = apiResult.text;
          let thoughts = "";
          const tagMatch = apiResult.text.match(/<thinking>([\s\S]*?)<\/thinking>/);
          if (tagMatch) {
              thoughts = tagMatch[1].trim();
              finalContent = aiResult.replace(/<thinking>[\s\S]*?<\/thinking>/, "").trim();
          } else if (aiResult.includes("設計邏輯")) {
              const contentStartMatch = aiResult.match(/(\n\n|^)(#\s+.*|\*\*\*.*\*\*\*|- \*\*.*)/);
              if (contentStartMatch) {
                   const startIndex = aiResult.indexOf(contentStartMatch[0]);
                   thoughts = aiResult.substring(0, startIndex).trim();
                   finalContent = aiResult.substring(startIndex).trim();
              }
          }

          setAiThinking(thoughts);
          setGeneratedContent(finalContent);
          if (!thoughts && finalContent) setAiResult(finalContent);

      } catch (e) {
          setAiResult("生成失敗。");
      } finally {
          setIsGenerating(false);
      }
  };

  // ============================================================================
  // --- 5. 時間軸管理功能 (Timeline Management - NEW) ---
  // ============================================================================
  const handleInsertStage = (index: number) => {
      const name = prompt("請輸入新階段/場景名稱：");
      if (!name) return;
      
      const newStage: WorldStage = {
          id: `stage_${Date.now()}`,
          name: name,
          description: "待補充...",
          isActive: false
      };
      
      const newStages = [...(project.worldStages || [])];
      newStages.splice(index, 0, newStage); // Insert at specific index
      updateWorldStages(project.id, newStages);
      onUpdate({ ...project, worldStages: newStages });
  };
  
  const handleGenerateFromRefs = async () => { 
      if (!project.references || project.references.length === 0) {
          alert("請先在「參考資料庫」上傳資料。");
          return;
      }
      if (content.length > 20 && !confirm("確定要讓 AI 根據參考資料重新生成並覆蓋嗎？")) return;

      setIsGenerating(true);
      setIsAiPanelOpen(true); 
      setAiResult("正在深度閱讀參考資料...");
      setAiThinking("");
      setGeneratedContent("");

      try {
          let instruction = activeTab === 'chars' 
            ? "【指令】請根據參考資料，生成一份角色設定列表。"
            : "【指令】請根據參考資料，生成詳細的世界觀設定。";

          if (showThoughts) instruction += "\n\n【思考指令】<thinking>解釋設計邏輯</thinking>";

          const result = await assistWorldBuilding(project, activeTab as 'chars' | 'world', instruction, aiProvider);

          setIsMockMode(result.isMock);
          let finalContent = result.text;
          let thoughts = "";
          const tagMatch = result.text.match(/<thinking>([\s\S]*?)<\/thinking>/);
          if (tagMatch) {
              thoughts = tagMatch[1].trim();
              finalContent = result.text.replace(/<thinking>[\s\S]*?<\/thinking>/, "").trim();
          }

          if (thoughts && showThoughts) setAiThinking(thoughts);
          setContent(finalContent);
          setAiResult("✅ 生成完成！");

      } catch (e) { setAiResult("生成失敗。"); } finally { setIsGenerating(false); }
  };
  
  const handleSuggestSuddenEvent = async () => { 
      setIsGenerating(true); setSuggestionType('events'); setAiThinking(""); setGeneratedContent(""); setAiResult("");
      try {
          const prompt = `【指令】請根據目前的世界觀與角色設定，隨機生成 3 個「突發事件」或「劇情轉折」。\n列表輸出：1. 事件名 2. 情境 3. 後果`;
          const result = await assistWorldBuilding(project, 'world', prompt, aiProvider);
          setIsMockMode(result.isMock);
          const events = result.text.split(/\n(?=\d+\.|- \*\*)/).filter(s => s.trim().length > 0);
          setSuggestions(events);
          setAiResult("以下是隨機突發事件：");
      } catch (e) { setAiResult("生成失敗。"); } finally { setIsGenerating(false); }
  };

  const handleLoadGraph = async () => {
      setIsGraphLoading(true);
      try { const data = await analyzeRelationships(project); setGraphData(data); } catch(e){} finally { setIsGraphLoading(false); }
  };
  
  const handleAnalyzeCharGaps = async () => {
      setIsAiPanelOpen(true); setIsGenerating(true); setSuggestionType('chars'); setAiThinking(""); setGeneratedContent("");
      try { const res = await suggestCharacterGaps(project); setSuggestions(res); setAiResult("角色缺口分析："); } catch(e){} finally { setIsGenerating(false); }
  };
  
  const handleAddSuggestion = (suggestion: string) => {
      const cleanText = suggestion.replace(/\*\*/g, ""); 
      const newContent = content + "\n\n" + (suggestionType === 'events' ? "### ⚡ 突發事件紀錄\n" : "") + cleanText;
      setContent(newContent);
      setSuggestions(prev => prev.filter(s => s !== suggestion));
  };
  
  const handleAddStageSuggestion = (stage: WorldStage) => {
      const newStages = [...(project.worldStages || []), stage];
      updateWorldStages(project.id, newStages);
      onUpdate({ ...project, worldStages: newStages });
      setSuggestions(prev => prev.filter(s => s.id !== stage.id));
  };
  
  const handleSuggestNextStages = async () => {
      setIsGenerating(true); setSuggestionType('stages'); setAiThinking(""); setGeneratedContent("");
      try { const stages = await suggestNextStage(project); setSuggestions(stages); setAiResult("建議場景："); } catch(e){} finally { setIsGenerating(false); }
  };
  
  const handleSetActiveStage = (id: string) => {
      if(!project.worldStages) return;
      const newStages = project.worldStages.map(s => ({ ...s, isActive: s.id === id }));
      updateWorldStages(project.id, newStages);
      onUpdate({ ...project, worldStages: newStages });
  };
  
  const handleDeleteStage = (id: string) => {
      if(!confirm("刪除此階段？")) return;
      const newStages = project.worldStages?.filter(s => s.id !== id) || [];
      updateWorldStages(project.id, newStages);
      onUpdate({ ...project, worldStages: newStages });
  };

  return (
    <div className="flex h-full bg-gray-950 overflow-hidden">
      {/* Main Content */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${isAiPanelOpen ? 'w-2/3' : 'w-full'}`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-900">
            <div className="flex space-x-2">
                <Button variant={activeTab === 'chars' ? 'primary' : 'ghost'} onClick={() => setActiveTab('chars')} size="sm">
                    <User size={16} className="mr-2"/> 角色設定
                </Button>
                <Button variant={activeTab === 'world' ? 'primary' : 'ghost'} onClick={() => setActiveTab('world')} size="sm">
                    <MapPin size={16} className="mr-2"/> 環境/劇情
                </Button>
                <Button variant={activeTab === 'graph' ? 'primary' : 'ghost'} onClick={() => setActiveTab('graph')} size="sm">
                    <Share2 size={16} className="mr-2"/> 關係圖譜
                </Button>
            </div>
            <div className="flex space-x-2 items-center">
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
                        本地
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
                        Gemini
                        {aiProvider === 'gemini' && <Zap size={10} className="ml-1 text-yellow-400 fill-yellow-400" />}
                    </button>
                </div>

                {!isAiPanelOpen && activeTab !== 'graph' && (
                    <Button onClick={() => { setIsAiPanelOpen(true); setSuggestionType('text'); }} variant="secondary" size="sm">
                        <Sparkles size={16} className="mr-2 text-indigo-400"/> AI 助手
                    </Button>
                )}
                
                {/* 角色同步更新按鈕 (NEW) */}
                {activeTab === 'chars' && (
                    <>
                        <Button onClick={handleSyncCharsWithWorld} variant="secondary" size="sm" className="text-yellow-400 border-yellow-500/30">
                            <History size={16} className="mr-2"/> 劇情同步更新
                        </Button>
                        <Button onClick={handleAnalyzeCharGaps} variant="secondary" size="sm" className="border border-indigo-500/30 text-indigo-300">
                            <AlertCircle size={16} className="mr-2"/> 缺口分析
                        </Button>
                    </>
                )}
                {activeTab !== 'graph' && (
                     <Button onClick={handleSave} size="sm">儲存文本</Button>
                )}
            </div>
        </div>

        {/* Dynamic Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-950 relative">
            {activeTab === 'chars' && (
                <textarea
                    className="w-full h-full bg-transparent text-gray-200 p-6 font-mono text-sm resize-none outline-none leading-relaxed"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="# 角色列表..."
                />
            )}
            
            {activeTab === 'world' && (
                <div className="p-6">
                    {/* Timeline Visualizer (Enhanced with Insert) */}
                    <div className="mb-8">
                        <h3 className="text-white font-serif text-lg mb-4 flex items-center justify-between">
                            <span className="flex items-center"><GitBranch className="mr-2 text-emerald-500"/> 時間軸/劇情線</span>
                            <button onClick={() => {setIsAiPanelOpen(true); handleSuggestNextStages();}} className="text-xs text-indigo-400 hover:text-white flex items-center">
                                <Plus size={12} className="mr-1"/> AI 建議後續
                            </button>
                        </h3>
                        
                        <div className="flex items-start space-x-2 overflow-x-auto pb-6 custom-scrollbar min-h-[160px]">
                            {/* Start Node */}
                            <div className="flex-shrink-0 flex items-center pt-8">
                                <div className="w-2 h-2 rounded-full bg-gray-700"></div>
                                <div className="w-8 h-0.5 bg-gray-800"></div>
                            </div>

                            {project.worldStages?.map((stage, idx) => (
                                <div key={stage.id} className="flex-shrink-0 flex items-center group relative">
                                    {/* Insert Button Before (NEW) */}
                                    <button 
                                        onClick={() => handleInsertStage(idx)}
                                        className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-gray-800 border border-gray-600 text-gray-400 hover:text-white hover:bg-indigo-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                                        title="在此處插入新階段"
                                    >
                                        <Plus size={12} />
                                    </button>

                                    <div className={`relative w-56 p-3 rounded-lg border ${stage.isActive ? 'border-emerald-500 bg-emerald-900/10' : 'border-gray-800 bg-gray-900'} hover:border-indigo-500 transition-colors`}>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="font-bold text-gray-200 truncate text-sm">{stage.name}</span>
                                            <button onClick={() => handleDeleteStage(stage.id)} className="text-gray-600 hover:text-red-400"><X size={12}/></button>
                                        </div>
                                        <p className="text-[10px] text-gray-500 line-clamp-2 h-8 mb-2">{stage.description}</p>
                                        <div className="flex justify-between items-center">
                                            {!stage.isActive && (
                                                <button onClick={() => handleSetActiveStage(stage.id)} className="text-[10px] text-gray-400 hover:text-white">設為當前</button>
                                            )}
                                            {stage.isActive && <span className="text-[10px] text-emerald-500 flex items-center"><CheckCircle2 size={10} className="mr-1"/>進行中</span>}
                                        </div>
                                    </div>
                                    
                                    <ArrowRight className="mx-2 text-gray-800" size={16} />
                                </div>
                            ))}
                            
                            {/* Append Button */}
                            <button 
                                onClick={() => handleInsertStage((project.worldStages?.length || 0))}
                                className="flex-shrink-0 w-12 h-28 flex items-center justify-center border-2 border-dashed border-gray-800 rounded-lg hover:border-indigo-500 hover:text-indigo-400 text-gray-600 transition-colors ml-2"
                            >
                                <Plus size={20} />
                            </button>
                        </div>
                    </div>

                    <div className="border-t border-gray-800 pt-6">
                        <h3 className="text-gray-400 text-sm mb-2 flex items-center">
                            <Edit3 size={14} className="mr-2"/> 詳細設定與劇情文本 (可編輯)
                        </h3>
                        <textarea
                            className="w-full h-96 bg-gray-900 text-gray-300 p-4 rounded-md font-mono text-sm border border-gray-800 resize-none outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed"
                            value={content} 
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="# 世界觀與劇情紀錄..."
                        />
                    </div>
                </div>
            )}
            
            {activeTab === 'graph' && (
                <div className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-white font-serif text-lg">關係圖譜</h3>
                        <Button onClick={handleLoadGraph} variant="secondary" size="sm" disabled={isGraphLoading}>
                            <RefreshCw size={16} className={`mr-2 ${isGraphLoading ? 'animate-spin' : ''}`}/> 重新分析
                        </Button>
                    </div>
                    <div className="flex-1 bg-gray-900 rounded-lg border border-gray-800 relative overflow-hidden">
                        {isGraphLoading ? <Loader2 className="animate-spin m-auto mt-20 text-indigo-500"/> : <ForceGraph data={graphData} width={800} height={600} />}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* Right AI Panel (Enhanced) */}
      {isAiPanelOpen && activeTab !== 'graph' && (
        <div className="w-96 border-l border-gray-800 bg-gray-900 flex flex-col shadow-xl z-10 transition-all">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-850">
                <h3 className="font-bold text-white flex items-center">
                    <Sparkles size={18} className="mr-2 text-indigo-400"/> 
                    {suggestionType === 'events' ? '突發事件' : 'AI 靈感助手'}
                </h3>
                <div className="flex space-x-1">
                    <button onClick={handleSuggestSuddenEvent} className="p-1 text-yellow-500 hover:text-yellow-400" title="生成突發事件"><Zap size={18}/></button>
                    <button onClick={() => setIsAiPanelOpen(false)} className="text-gray-400 hover:text-white p-1"><X size={18}/></button>
                </div>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
                {isGenerating ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                        <Loader2 size={32} className="animate-spin mb-3 text-indigo-500"/>
                        <p className="text-sm">AI 正在創作中...</p>
                    </div>
                ) : (
                    <>
                        {/* Thinking & Result Display */}
                        {aiThinking && showThoughts && (
                            <div className="mb-4 bg-indigo-900/20 p-3 rounded-lg border border-indigo-500/30">
                                <h4 className="text-xs font-bold text-indigo-400 mb-2 flex items-center"><Brain size={12} className="mr-1"/> AI 思路</h4>
                                <div className="text-xs text-indigo-200 leading-relaxed whitespace-pre-wrap">{aiThinking}</div>
                            </div>
                        )}
                        {aiResult && !generatedContent && <div className="text-sm text-gray-300 mb-4 whitespace-pre-wrap">{aiResult}</div>}
                        {generatedContent && (
                            <div className="mb-4">
                                <div className="bg-gray-950 p-3 rounded border border-gray-700 text-xs text-gray-300 font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">{generatedContent}</div>
                                <Button onClick={handleAppendContent} size="sm" className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700"><Plus size={14} className="mr-1"/> 加入</Button>
                            </div>
                        )}
                        {suggestions.length > 0 && (
                            <div className="space-y-3 mb-6">
                                {suggestions.map((s, idx) => (
                                    <div key={idx} className="bg-gray-950 p-3 rounded border border-gray-800 hover:border-indigo-500/50">
                                        <p className="text-xs text-gray-300 mb-2">{typeof s === 'string' ? s : s.name}</p>
                                        <Button onClick={() => typeof s === 'string' ? handleAddSuggestion(s) : handleAddStageSuggestion(s)} size="sm" variant="secondary" className="w-full text-xs">加入</Button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* ======================================================= */}
                        {/* TEMPLATE SECTION: DYNAMIC BASED ON TAB */}
                        {/* ======================================================= */}
                        
                        {!generatedContent && suggestionType === 'text' && (
                            <div className="mt-2">
                                {/* Mode: Characters */}
                                {activeTab === 'chars' && (
                                    <>
                                        <div className="flex items-center justify-between mb-3 bg-gray-800/50 p-2 rounded border border-gray-700">
                                            <label className="text-xs text-gray-400 flex items-center"><Users size={12} className="mr-1"/> 數量: <span className="text-indigo-400 ml-1 font-bold">{generationCount}</span></label>
                                            <input type="range" min="1" max="10" value={generationCount} onChange={(e) => setGenerationCount(parseInt(e.target.value))} className="w-32 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"/>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-gray-500 font-bold flex items-center"><Tag size={12} className="mr-1"/> 角色標籤</label>
                                            <button onClick={() => setShowTemplates(!showTemplates)} className="text-[10px] text-indigo-400 flex items-center">{showTemplates ? '收起' : '展開'} <ChevronDown size={10}/></button>
                                        </div>
                                        {showTemplates && (
                                            <div className="space-y-2 mb-4 bg-gray-800/30 p-2 rounded border border-gray-800 max-h-60 overflow-y-auto custom-scrollbar">
                                                {[
                                                    { title: "定位", items: POSITIONS, selected: selectedPositions, setInc: setSelectedPositions, excluded: excludedPositions, setExc: setExcludedPositions },
                                                    { title: "性別", items: GENDERS, selected: selectedGenders, setInc: setSelectedGenders, excluded: excludedGenders, setExc: setExcludedGenders },
                                                    { title: "身份", items: ROLES, selected: selectedRoles, setInc: setSelectedRoles, excluded: excludedRoles, setExc: setExcludedRoles },
                                                    { title: "性格", items: PERSONALITIES, selected: selectedPersonalities, setInc: setSelectedPersonalities, excluded: excludedPersonalities, setExc: setExcludedPersonalities },
                                                    { title: "特質", items: TRAITS, selected: selectedTraits, setInc: setSelectedTraits, excluded: excludedTraits, setExc: setExcludedTraits }
                                                ].map(g => (
                                                    <div key={g.title} className="border-b border-gray-800/50 pb-2 last:border-0">
                                                        <div className="flex justify-between cursor-pointer py-1" onClick={() => toggleSection(g.title)}>
                                                            <span className="text-[10px] font-bold text-gray-400">{g.title}</span>
                                                            <ChevronDown size={10} className={`text-gray-500 ${openSections[g.title] ? 'rotate-180' : ''}`}/>
                                                        </div>
                                                        {openSections[g.title] && <div className="flex flex-wrap gap-1 mt-1">{g.items.map(i => (
                                                            <button key={i} onClick={() => toggleTagState(i, g.selected, g.setInc, g.excluded, g.setExc)} className={`text-[10px] px-2 py-0.5 rounded-full border ${g.selected.includes(i) ? 'bg-indigo-600 border-indigo-500 text-white' : g.excluded?.includes(i) ? 'bg-red-600 border-red-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-400'}`}>{i}</button>
                                                        ))}</div>}
                                                    </div>
                                                ))}
                                                <button onClick={clearSelections} className="text-[10px] text-red-400 w-full text-center mt-2">清除所有</button>
                                            </div>
                                        )}
                                    </>
                                )}

                                {/* Mode: World / Story */}
                                {activeTab === 'world' && (
                                    <>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs text-gray-500 font-bold flex items-center"><MessageSquare size={12} className="mr-1"/> 劇情與環境模板 (100+)</label>
                                            <button onClick={() => setShowTemplates(!showTemplates)} className="text-[10px] text-indigo-400 flex items-center">{showTemplates ? '收起' : '展開'} <ChevronDown size={10}/></button>
                                        </div>
                                        {showTemplates && (
                                            <div className="space-y-2 mb-4 bg-gray-800/30 p-2 rounded border border-gray-800 max-h-80 overflow-y-auto custom-scrollbar">
                                                {/* World Tags */}
                                                <div className="text-[10px] font-bold text-emerald-400 mt-2 mb-1 pl-1">🌍 世界觀設定</div>
                                                {Object.entries(WORLD_TAGS).map(([category, items]) => (
                                                    <div key={category} className="border-b border-gray-800/50 pb-2 last:border-0">
                                                        <div className="flex justify-between cursor-pointer py-1" onClick={() => toggleSection(category)}>
                                                            <span className="text-[10px] font-bold text-gray-400">{category}</span>
                                                            <ChevronDown size={10} className={`text-gray-500 ${openSections[category] ? 'rotate-180' : ''}`}/>
                                                        </div>
                                                        {openSections[category] && <div className="flex flex-wrap gap-1 mt-1">{items.map(i => (
                                                            <button key={i} onClick={() => toggleTagState(i, selectedWorldTags, setSelectedWorldTags)} className={`text-[10px] px-2 py-0.5 rounded-full border ${selectedWorldTags.includes(i) ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-400'}`}>{i}</button>
                                                        ))}</div>}
                                                    </div>
                                                ))}
                                                
                                                {/* Story Tags */}
                                                <div className="text-[10px] font-bold text-pink-400 mt-4 mb-1 pl-1">📖 劇情/聊天創作</div>
                                                {Object.entries(STORY_TAGS).map(([category, items]) => (
                                                    <div key={category} className="border-b border-gray-800/50 pb-2 last:border-0">
                                                        <div className="flex justify-between cursor-pointer py-1" onClick={() => toggleSection(category)}>
                                                            <span className="text-[10px] font-bold text-gray-400">{category}</span>
                                                            <ChevronDown size={10} className={`text-gray-500 ${openSections[category] ? 'rotate-180' : ''}`}/>
                                                        </div>
                                                        {openSections[category] && <div className="flex flex-wrap gap-1 mt-1">{items.map(i => (
                                                            <button key={i} onClick={() => toggleTagState(i, selectedStoryTags, setSelectedStoryTags)} className={`text-[10px] px-2 py-0.5 rounded-full border ${selectedStoryTags.includes(i) ? 'bg-pink-600 border-pink-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-400'}`}>{i}</button>
                                                        ))}</div>}
                                                    </div>
                                                ))}
                                                <button onClick={clearSelections} className="text-[10px] text-red-400 w-full text-center mt-2">清除所有</button>
                                            </div>
                                        )}
                                    </>
                                )}

                                <textarea
                                    className="w-full bg-gray-950 border border-gray-700 rounded p-3 text-sm text-gray-200 focus:ring-1 focus:ring-indigo-500 outline-none h-24 resize-none mb-2"
                                    placeholder={activeTab === 'chars' ? "額外指令..." : "輸入劇情/環境指令，或點選上方標籤來創作..."}
                                    value={aiInstruction}
                                    onChange={(e) => setAiInstruction(e.target.value)}
                                />
                                <Button className="w-full" onClick={handleManualAiGenerate}>
                                    <Sparkles size={14} className="mr-2"/> 
                                    {activeTab === 'chars' ? "生成角色" : "生成劇情/環境"}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
      )}
    </div>
  );
};