import { Project, WorldStage } from '../types';

const API_URL = 'http://localhost:8000';

// 新增：定義提供者類型
export type AIProvider = 'local' | 'gemini';

// Helper to construct the context object for the backend
const buildContext = (project: Project) => ({
    chars: project.chars,
    world: project.world,
    summary: project.summary,
    config: project.config,
    references: project.references
});

// 將超時設定為 5 分鐘 (300000 ms)，因為本地 LLM 生成真的很慢
const REQUEST_TIMEOUT = 300000;



async function postToBackend(endpoint: string, body: any, mockResponse: any): Promise<any> {

    const controller = new AbortController();

    const id = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);



    try {

        console.log(`[API] 發送請求至 ${endpoint}...`); // Debug log

       

        const response = await fetch(`${API_URL}${endpoint}`, {

            method: 'POST',

            headers: { 'Content-Type': 'application/json' },

            body: JSON.stringify(body),

            signal: controller.signal // 加入 signal 控制超時

        });

       

        clearTimeout(id); // 成功回應後清除計時器



        if (!response.ok) {

            // 嘗試讀取後端回傳的詳細錯誤訊息

            const errorText = await response.text();

            throw new Error(`Server Error ${response.status}: ${errorText}`);

        }

       

        return await response.json();

    } catch (error: any) {

        clearTimeout(id);

       

        // 分辨是超時還是未連線

        if (error.name === 'AbortError') {

            console.error(`[API Timeout] 請求 ${endpoint} 超時 (超過 ${REQUEST_TIMEOUT/1000} 秒)`);

            alert("⚠️ 生成超時：本地 AI 運算時間過長，請嘗試縮短指令或檢查後端 console。");

        } else {

            console.warn(`[API Error] Backend connection failed for ${endpoint}.`, error);

        }



        // 回傳模擬數據，確保 UI 不會崩潰

        return mockResponse;

    }

}

export const fetchAvailableModels = async (): Promise<string[]> => {
    // Default fallback models if backend is down
    const mockModels = ['llama3:latest', 'mistral', 'gemma:2b', 'llama2', 'neutral-story-writer'];
    try {
        const response = await fetch(`${API_URL}/models`);
        if (!response.ok) throw new Error("Failed to fetch models");
        const data = await response.json();
        // If the backend returns an empty list (e.g., ollama not running), return defaults
        return data.models && data.models.length > 0 ? data.models : mockModels;
    } catch (e) {
        console.warn("Could not fetch models from backend, using defaults.");
        return mockModels;
    }
};

export const generateStory = async (
    project: Project,
    instruction: string,
    provider: AIProvider = 'local' // 預設為本地
): Promise<{ text: string, isMock: boolean }> => {

    const mockData = {
        text: `[模擬模式] (${provider === 'gemini' ? 'Gemini' : 'Local'})\n無法連線後端。\n指令：${instruction}`,
        isMock: true
    };

    const data = await postToBackend('/generate', {
        project_id: project.id,
        instruction,
        provider, // 傳送 provider 給後端
        context: buildContext(project)
    }, mockData);

    return { text: data.text, isMock: !!data.isMock };
};

// FIX: Added 'model' parameter
export const summarizeText = async (text: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[模擬摘要] (後端未連線) ${text.slice(0, 50)}...` };
    
    const data = await postToBackend('/summarize', {
        text: text,
        model: model // Pass the correct model
    }, mockData);

    return data.text;
}

// FIX: Added 'model' parameter
export const refineStyle = async (roughIdeas: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[模擬擴寫] 基於您的想法「${roughIdeas}」，建議風格為：第三人稱全知視角，強調感官描寫...` };
    
    const data = await postToBackend('/refine', {
        instruction: roughIdeas,
        model: model // Pass the correct model
    }, mockData);

    return data.text;
}

// FIX: Added 'model' parameter
export const checkConsistency = async (currentDraft: string, summary: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[模擬檢查] 邏輯檢查功能目前僅在完整後端環境下可用。\n\n目前草稿長度：${currentDraft.length} 字。` };

    const data = await postToBackend('/analyze/consistency', {
        draft: currentDraft,
        summary: summary,
        model: model // Pass the correct model
    }, mockData);

    return data.text;
}

export const assistWorldBuilding = async (
    project: Project,
    category: 'chars' | 'world',
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ text: string, isMock: boolean }> => {

    const mockData = {
        text: `[模擬生成] (${provider})\n針對「${instruction}」的建議...`,
        isMock: true
    };

    const data = await postToBackend('/assist/world', {
        project_id: project.id,
        category,
        instruction,
        provider, // 傳送 provider
        context: buildContext(project)
    }, mockData);

    return { text: data.text, isMock: !!data.isMock };
}

// --- NEW FUNCTION: Batch Generation Support ---
export const assistWorldBuildingBatch = async (
    project: Project,
    category: 'chars' | 'world',
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ text: string, isMock: boolean }> => {

    const mockData = {
        text: `[模擬批量生成] (${provider})\n角色 1\n---\n角色 2\n---\n請啟動 Python 後端以獲得真實 AI 建議。`,
        isMock: true
    };

    // Calls the new specialized backend endpoint with lower temperature
    const data = await postToBackend('/assist/world/batch', {
        project_id: project.id,
        category,
        instruction,
        provider, // 傳送 provider
        context: buildContext(project)
    }, mockData);

    return { text: data.text, isMock: !!data.isMock };
}

export const suggestCharacterGaps = async (project: Project): Promise<string[]> => {
    const mockData = { suggestions: [
        "**[模擬結果] 影藏者**：請啟動 Python 後端。", 
        "**[模擬結果] 系統導師**：偵測到您尚未連線至 Ollama。"
    ]};

    const data = await postToBackend('/analyze/gaps', {
        project_id: project.id,
        context: buildContext(project)
    }, mockData);

    return data.suggestions;
}

export const suggestNextStage = async (project: Project): Promise<WorldStage[]> => {
    const mockData = { stages: [
        { id: "mock1", name: "模擬：繁華王都", description: "後端尚未連線。", isActive: false },
        { id: "mock2", name: "模擬：星際港口", description: "請確認 backend/main.py 是否執行中。", isActive: false }
    ]};

    // Call the new /analyze/stages endpoint
    const data = await postToBackend('/analyze/stages', {
        project_id: project.id,
        context: buildContext(project)
    }, mockData);
    
    return data.stages;
}

export const analyzeRelationships = async (project: Project): Promise<{nodes: string[], links: {source: string, target: string, label: string}[]}> => {
    const mockData = {
        nodes: ['主角', '反派', '導師'],
        links: [
            { source: '主角', target: '反派', label: '宿敵' },
            { source: '主角', target: '導師', label: '師徒' }
        ]
    };

    const data = await postToBackend('/analyze/relationships', {
        project_id: project.id,
        context: buildContext(project)
    }, mockData);

    return data;
}