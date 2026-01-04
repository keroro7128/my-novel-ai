import time
import json
import logging
import httpx
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# 設定日誌
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# 設定 Ollama 的位置
OLLAMA_API_URL = "http://localhost:11434"

# 設定 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Pydantic Models ---

class ContextData(BaseModel):
    chars: str
    world: str
    summary: str
    config: Dict[str, Any]
    references: Optional[List[Dict[str, Any]]] = []


class GenerateRequest(BaseModel):
    project_id: str
    instruction: str
    context: ContextData


class RefineRequest(BaseModel):
    instruction: str
    model: str = "llama3"


class WorldAssistRequest(BaseModel):
    project_id: str
    category: str
    instruction: str
    context: ContextData


class AnalyzeRequest(BaseModel):
    project_id: str
    context: ContextData


class SummarizeRequest(BaseModel):
    text: str
    model: str = "llama3"


class ConsistencyRequest(BaseModel):
    draft: str
    summary: str
    model: str = "llama3"


# --- Helper Functions ---

async def query_ollama(model: str, prompt: str, system: str = "", temperature: float = 0.7, context: int = 4096, top_p: float = 0.9, presence_penalty: float = 0.0) -> str:
    url = f"{OLLAMA_API_URL}/api/generate"
    if not model: model = "llama3"

    payload = {
        "model": model, "prompt": prompt, "system": system, "stream": False,
        "options": {
            "temperature": temperature, 
            "num_ctx": context,
            "top_p": top_p,
            "presence_penalty": presence_penalty
        }
    }

    try:
        # Increase timeout for large models and complex prompts
        timeout = 300.0 if context > 4096 else 180.0
        async with httpx.AsyncClient(timeout=timeout) as client:
            logger.info(f"Ollama Request: {model} (timeout: {timeout}s, temp: {temperature}, top_p: {top_p})")
            response = await client.post(url, json=payload)
            response.raise_for_status()
            return response.json().get("response", "")
    except httpx.TimeoutException as exc:
        logger.error(f"Ollama Timeout after {timeout}s: {exc}")
        raise HTTPException(status_code=504, detail=f"Ollama request timed out after {timeout} seconds. The model may be busy or the prompt is too complex.")
    except httpx.ConnectError as exc:
        logger.error(f"Ollama Connection Error: {exc}")
        raise HTTPException(status_code=503, detail="Cannot connect to Ollama. Please ensure Ollama is running.")
    except Exception as exc:
        logger.error(f"Ollama Error: {exc}", exc_info=True)
        raise HTTPException(status_code=503, detail=str(exc))


def build_system_prompt(context: ContextData) -> str:
    config = context.config
    refs_text = ""
    if context.references:
        refs_text = "\n相關參考資料:\n" + "\n".join(
            [f"- {r.get('title')}: {r.get('content')[:200]}..." for r in context.references])

    return f"""
你是一個專業的小說寫作助手。
專案標題: {config.get('title', '未命名')}
類型: {config.get('genre', '一般')}
基調: {config.get('tone', '中性')}
寫作風格指導: {config.get('writing_style', '無特別指定')}

以下是世界觀摘要:
{context.world[:1500]}

以下是主要角色:
{context.chars[:1500]}

以下是目前劇情摘要 (Memory):
{context.summary}

{refs_text}
"""


# --- API Routes ---

@app.get("/")
def read_root():
    return {"status": "ok", "message": "LNA Backend Running"}


@app.get("/models")
async def get_models():
    url = f"{OLLAMA_API_URL}/api/tags"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url)
            if response.status_code == 200:
                models = [m['name'] for m in response.json().get('models', [])]
                return {"models": models}
            return {"models": []}
    except:
        return {"models": []}


@app.post("/generate")
async def generate_story(req: GenerateRequest):
    system_prompt = build_system_prompt(req.context)
    model = req.context.config.get("model", "llama3")
    prompt = f"續寫指令: {req.instruction}\n\n請根據上述設定與劇情脈絡，續寫一段約 300-800 字的內容。請直接輸出小說內容，不要有開場白。"
    text = await query_ollama(model, prompt, system_prompt)
    return {"text": text}


@app.post("/refine")
async def refine_style(req: RefineRequest):
    sys = "你是一個資深的文學編輯。任務：將用戶的想法轉化為具體、專業的寫作風格指導 (System Prompt)。"
    prompt = f"用戶想法: {req.instruction}\n\n請擴寫為一段詳細的寫作風格描述，包含敘事視角、修辭習慣、節奏感等。"
    text = await query_ollama(req.model, prompt, sys)
    return {"text": text}


@app.post("/assist/world")
async def assist_world(req: WorldAssistRequest):
    model = req.context.config.get("model", "llama3")
    system_prompt = build_system_prompt(req.context)
    # Use the full instruction from frontend as the prompt
    prompt = req.instruction
    text = await query_ollama(model, prompt, system_prompt)
    return {"text": text}


@app.post("/assist/world/batch")
async def assist_world_batch(req: WorldAssistRequest):
    model = req.context.config.get("model", "llama3")
    system_prompt = build_system_prompt(req.context)
    prompt = req.instruction
    
    # Extract generation count from instruction if possible
    import re
    count_match = re.search(r'批量生成.*?(\d+).*?個', prompt)
    generation_count = int(count_match.group(1)) if count_match else 1
    
    logger.info(f"Batch Generation Request: model={model}, count={generation_count}")
    
    try:
        # ✅ 修正: 提高創造力參數以避免過度擬合
        text = await query_ollama(
            model, 
            prompt, 
            system_prompt, 
            temperature=0.85,  # 提高創造力 (原本是 0.3)
            context=8192,
            top_p=0.9,         # 增加詞彙豐富度
            presence_penalty=1.2  # 懲罰重複出現的詞，強迫創新
        )
        
        # Basic validation: check if output contains expected number of separators
        separators = text.count('---')
        if generation_count > 1 and separators < generation_count - 1:
            logger.warning(f"Batch generation may be incomplete. Expected {generation_count-1} separators, got {separators}")
        
        return {"text": text}
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Batch generation error: {exc}", exc_info=True)
        raise HTTPException(status_code=503, detail=f"Batch generation failed: {str(exc)}")


@app.post("/analyze/gaps")
async def analyze_gaps(req: AnalyzeRequest):
    model = req.context.config.get("model", "llama3")
    sys = "你是一個劇本分析師，擅長找出故事角色缺口。"
    prompt = f"角色：\n{req.context.chars}\n\n劇情：\n{req.context.summary}\n\n請列出 3 個建議新增的角色類型與原因 (條列式)。"
    text = await query_ollama(model, prompt, sys)
    suggestions = [line.strip() for line in text.split('\n') if
                   line.strip() and (line.strip().startswith('-') or line.strip()[0].isdigit())]
    return {"suggestions": suggestions if suggestions else [text]}


@app.post("/analyze/stages")
async def analyze_stages(req: AnalyzeRequest):
    model = req.context.config.get("model", "llama3")
    sys = "你是一個故事結構專家 (Hero's Journey)。"
    prompt = f"目前時間軸：\n{req.context.world}\n\n請建議 2 個接下來的場景階段。回傳純 JSON 格式: [{{ \"name\": \"...\", \"description\": \"...\" }}]。"
    try:
        text = await query_ollama(model, prompt, sys + " 只回傳 JSON。")
        clean_json = text.replace("```json", "").replace("```", "").strip()
        data = json.loads(clean_json)
        stages = [{"id": f"gen_{int(time.time())}_{i}", "name": d.get("name"), "description": d.get("description"),
                   "isActive": False} for i, d in enumerate(data)]
        return {"stages": stages}
    except:
        return {"stages": [{"id": "err", "name": "解析失敗", "description": "AI 回傳格式錯誤", "isActive": False}]}


# --- 新增的接口 ---

@app.post("/summarize")
async def summarize_text(req: SummarizeRequest):
    sys = "你是一個精確的摘要助手。"
    prompt = f"請將以下小說段落總結為 50-100 字的劇情大綱，保留關鍵人名與事件：\n\n{req.text}"
    text = await query_ollama(req.model, prompt, sys)
    return {"text": text}


@app.post("/analyze/consistency")
async def analyze_consistency(req: ConsistencyRequest):
    sys = "你是一個嚴格的邏輯編輯，負責檢查小說連貫性。"
    prompt = f"""
    歷史劇情摘要 (Memory):
    {req.summary}

    最新草稿 (Draft):
    {req.draft}

    請檢查最新草稿是否與歷史劇情產生矛盾 (如：已死去的角色復活、地點錯誤、個性崩壞)。
    如果沒有矛盾，請回答「邏輯一致」。如果有，請指出具體矛盾點。
    """
    text = await query_ollama(req.model, prompt, sys)
    return {"text": text}


# --- 請追加到 backend/main.py 中 ---

@app.post("/analyze/relationships")
async def analyze_relationships(req: AnalyzeRequest):
    model = req.context.config.get("model", "llama3")
    context = req.context

    system_prompt = "你是一個精確的資料分析師。你的任務是從小說設定中提取人物關係圖譜。"
    prompt = f"""
    以下是角色設定：
    {context.chars}

    以下是劇情摘要：
    {context.summary}

    請分析主要角色之間的人際關係。

    請回傳一個純 JSON 物件，格式如下：
    {{
        "nodes": ["角色A", "角色B", "角色C"],
        "links": [
            {{ "source": "角色A", "target": "角色B", "label": "朋友" }},
            {{ "source": "角色B", "target": "角色C", "label": "敵對" }}
        ]
    }}

    規則：
    1. nodes 陣列只包含人名。
    2. links 陣列描述關係，source 和 target 必須是 nodes 中的人名。
    3. label 請用簡短的詞彙（如：朋友、敵人、師徒、愛人）。
    4. 只回傳 JSON，不要有其他 Markdown 標記或文字。
    """

    try:
        response_text = await query_ollama(model, prompt, system_prompt + " 重要：只回傳純 JSON。")
        # 清理 JSON
        cleaned_json = response_text.replace("```json", "").replace("```", "").strip()
        data = json.loads(cleaned_json)

        # 簡單驗證結構
        if "nodes" in data and "links" in data:
            return data
        else:
            raise ValueError("Invalid JSON structure")

    except Exception as e:
        logger.error(f"Relationship analysis failed: {e}")
        # 回傳一個簡單的 fallback，避免前端壞掉
        return {
            "nodes": ["讀取失敗"],
            "links": []
        }


if __name__ == "__main__":
    import uvicorn
    # 增加 timeout_keep_alive
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, timeout_keep_alive=300)