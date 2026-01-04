import { Project, WorldStage } from '../types';

const API_URL = 'http://localhost:8000';

export type AIProvider = 'local' | 'gemini';

const buildContext = (project: Project) => ({
    chars: project.chars,
    world: project.world,
    summary: project.summary,
    config: project.config,
    references: project.references
});

const REQUEST_TIMEOUT = 300000; // 5 minutes, as local LLMs can be slow

async function postToBackend(endpoint: string, body: any, mockResponse: any): Promise<any> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
        console.log(`[API] Posting to ${endpoint}...`);
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal
        });
        clearTimeout(id);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server Error ${response.status}: ${errorText}`);
        }
        return await response.json();
    } catch (error: any) {
        clearTimeout(id);
        if (error.name === 'AbortError') {
            console.error(`[API Timeout] Request to ${endpoint} timed out.`);
            alert("⚠️ Generation timed out: The local AI is taking too long to respond. Try a shorter instruction or check the backend console.");
        } else {
            console.warn(`[API Error] Backend connection failed for ${endpoint}.`, error);
        }
        return mockResponse;
    }
}

export const fetchAvailableModels = async (): Promise<string[]> => {
    const mockModels = ['llama3:latest', 'mistral', 'gemma:2b', 'llama2'];
    try {
        const response = await fetch(`${API_URL}/models`);
        if (!response.ok) throw new Error("Failed to fetch models");
        const data = await response.json();
        return data.models && data.models.length > 0 ? data.models : mockModels;
    } catch (e) {
        console.warn("Could not fetch models from backend, using defaults.");
        return mockModels;
    }
};

// --- NEW Smart Context-Aware Chapter Generation ---

export const generateChapterVariations = async (
    project: Project,
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ variations: string[], isMock: boolean }> => {
    const mockData = {
        variations: [
            `[Mock Variation 1] Following the instruction: "${instruction}"...`,
            `[Mock Variation 2] An unexpected twist related to: "${instruction}"...`,
            `[Mock Variation 3] Focusing on internal monologue for: "${instruction}"...`
        ],
        isMock: true
    };
    const data = await postToBackend('/generate_variations', {
        project_id: project.id,
        instruction,
        provider,
        context: buildContext(project)
    }, mockData);

    return { variations: data.variations, isMock: !!data.isMock };
};

export const judgeChapterVariations = async (
    project: Project,
    instruction: string,
    variations: string[],
    provider: AIProvider = 'local'
): Promise<{ selected_variation: string; justification: string; best_variation_index: number; isMock: boolean; }> => {
    const mockData = {
        selected_variation: variations[0],
        justification: "[Mock Judge] The first variation was chosen as it is the default mock selection.",
        best_variation_index: 0,
        isMock: true
    };

    const data = await postToBackend('/judge_variation', {
        project_id: project.id,
        instruction,
        variations,
        provider,
        context: buildContext(project)
    }, mockData);

    return {
        selected_variation: data.selected_variation,
        justification: data.justification,
        best_variation_index: data.best_variation_index,
        isMock: !!data.isMock
    };
};

// --- Other AI Functions ---

export const generateStory = async (
    project: Project,
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ text: string, isMock: boolean }> => {
    const mockData = { text: `[Legacy Mock] Backend not connected.\nInstruction: ${instruction}`, isMock: true };
    const data = await postToBackend('/generate', {
        project_id: project.id,
        instruction,
        provider,
        context: buildContext(project)
    }, mockData);
    return { text: data.text, isMock: !!data.isMock };
};

export const summarizeText = async (text: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[Mock Summary] (Backend not connected) ${text.slice(0, 50)}...` };
    const data = await postToBackend('/summarize', { text, model }, mockData);
    return data.text;
};

export const refineStyle = async (roughIdeas: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[Mock Refine] Based on your idea "${roughIdeas}", the suggested style is...` };
    const data = await postToBackend('/refine', { instruction: roughIdeas, model }, mockData);
    return data.text;
};

export const checkConsistency = async (currentDraft: string, summary: string, model: string = 'llama3'): Promise<string> => {
    const mockData = { text: `[Mock Check] Consistency check is unavailable in mock mode.\nDraft length: ${currentDraft.length} chars.` };
    const data = await postToBackend('/analyze/consistency', { draft: currentDraft, summary, model }, mockData);
    return data.text;
};

export const assistWorldBuilding = async (
    project: Project,
    category: 'chars' | 'world',
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ text: string, isMock: boolean }> => {
    const mockData = { text: `[Mock Assist] (${provider}) Suggestions for "${instruction}"...`, isMock: true };
    const data = await postToBackend('/assist/world', {
        project_id: project.id,
        category,
        instruction,
        provider,
        context: buildContext(project)
    }, mockData);
    return { text: data.text, isMock: !!data.isMock };
};

export const assistWorldBuildingBatch = async (
    project: Project,
    category: 'chars' | 'world',
    instruction: string,
    provider: AIProvider = 'local'
): Promise<{ text: string, isMock: boolean }> => {
    const mockData = { text: `[Mock Batch] Option 1\n---\nOption 2\n---\nPlease start the backend for real results.`, isMock: true };
    const data = await postToBackend('/assist/world/batch', {
        project_id: project.id,
        category,
        instruction,
        provider,
        context: buildContext(project)
    }, mockData);
    return { text: data.text, isMock: !!data.isMock };
};

export const suggestCharacterGaps = async (project: Project): Promise<string[]> => {
    const mockData = { suggestions: ["**[Mock] The Shadow Agent**: Please start the backend.", "**[Mock] The System Mentor**: Ollama connection not detected."] };
    const data = await postToBackend('/analyze/gaps', { project_id: project.id, context: buildContext(project) }, mockData);
    return data.suggestions;
};

export const suggestNextStage = async (project: Project): Promise<WorldStage[]> => {
    const mockData = { stages: [
        { id: "mock1", name: "Mock: The Glittering Capital", description: "Backend not connected.", isActive: false },
        { id: "mock2", name: "Mock: The Starship Port", description: "Is backend/main_hybrid.py running?", isActive: false }
    ]};
    const data = await postToBackend('/analyze/stages', { project_id: project.id, context: buildContext(project) }, mockData);
    return data.stages;
};

export const analyzeRelationships = async (project: Project): Promise<{nodes: string[], links: {source: string, target: string, label: string}[]}> => {
    const mockData = {
        nodes: ['Hero', 'Villain', 'Mentor'],
        links: [{ source: 'Hero', target: 'Villain', label: 'Rival' }, { source: 'Hero', target: 'Mentor', label: 'Student' }]
    };
    const data = await postToBackend('/analyze/relationships', { project_id: project.id, context: buildContext(project) }, mockData);
    return data;
};
