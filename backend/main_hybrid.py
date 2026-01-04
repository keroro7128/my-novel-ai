import os
import time
import json
import logging
import httpx
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# 新增：Google AI SDK 導入
try:
    import google.generativeai as genai
    GEMINI_AVAILABLE = True
except ImportError:
    GEMINI_AVAILABLE = False
    print("⚠️ Google Generative AI SDK 未安裝，將使用本地模型")

# 載入環境變數
try:
    from dotenv import load_dotenv
    import pathlib
    
    # 嘗試從上層目錄載入 .env.local (假設 main_hybrid.py 在 backend/ 目錄下)
    current_dir = pathlib.Path(__file__).parent
    env_path = current_dir.parent / ".env.local"
    
    if env_path.exists():
        print(f"正在載入環境變數檔案: {env_path}")
        load_dotenv(dotenv_path=env_path)
    else:
        print(f"⚠️ 找不到環境變數檔案: {env_path}，嘗試載入當前目錄的 .env.local")
        load_dotenv(".env.local")

    # 添加日誌以確認 GEMINI_API_KEY 是否正確載入
    key = os.getenv('GEMINI_API_KEY')
    if key:
        print(f"GEMINI_API_KEY: {key[:4]}...{key[-4:]} (已載入)")
    else:
        print("GEMINI_API_KEY: None")
except ImportError:
    print("⚠️ python-dotenv 未安裝，使用系統環境變數")

# 設定日誌
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Local Novel Architect Backend")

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

# 初始化 Gemini (如果可用)
if GEMINI_AVAILABLE:
    gemini_api_key = os.getenv("GEMINI_API_KEY")
    if gemini_api_key:
        genai.configure(api_key=gemini_api_key)
        print("✅ Gemini API 已配置")
    else:
        print("⚠️ 未找到 GEMINI_API_KEY 環境變數")
        GEMINI_AVAILABLE = False
else:
    print("⚠️ Google Generative AI SDK 未安裝，將使用本地模型")

# 添加日誌以確認 GEMINI_AVAILABLE 狀態
print(f"GEMINI_AVAILABLE 狀態: {GEMINI_AVAILABLE}")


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
    provider: str = "local"  # 新增：AI 提供者
    gemini_model: Optional[str] = "gemini-2.5-flash"  # 新增：Gemini 模型名稱
    context: ContextData


class RefineRequest(BaseModel):
    instruction: str
    provider: str = "local"  # 新增：AI 提供者
    model: str = "llama3"


class WorldAssistRequest(BaseModel):
    project_id: str
    category: str  # 'chars' or 'world'
    instruction: str
    provider: str = "local"  # 新增：AI 提供者
    context: ContextData


# --- Gemini 輔助函數 ---

# 修改 call_gemini 函數以支持動態模型選擇
def call_gemini(prompt: str, model_name: str = 'gemini-2.5-flash') -> str:
    """呼叫 Google Gemini API"""
    if not GEMINI_AVAILABLE:
        raise Exception("Gemini API 不可用")

    try:
        logger.info(f"🔄 呼叫 Gemini API，使用模型: {model_name}")
        model = genai.GenerativeModel(model_name)
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"❌ Gemini API 錯誤: {e}")
        raise e


# --- Ollama 輔助函數 ---

async def call_ollama(model: str, prompt: str) -> str:
    """呼叫本地 Ollama API"""
    try:
        logger.info(f"🔄 呼叫 Ollama 模型: {model}")

        async with httpx.AsyncClient(timeout=300.0) as client:  # 5 分鐘超時
            response = await client.post(
                f"{OLLAMA_API_URL}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": False
                }
            )

        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code, detail=f"Ollama API 錯誤: {response.text}")

        result = response.json()
        return result.get("response", "")

    except Exception as e:
        logger.error(f"❌ Ollama API 錯誤: {e}")
        raise HTTPException(status_code=500, detail=f"Ollama 錯誤: {str(e)}")


# --- 混合生成函數 (核心邏輯) ---

async def hybrid_generate(instruction: str, context: ContextData, provider: str = 'local', model: str = 'llama3', gemini_model: str = 'gemini-2.5-flash') -> str:
    """
    provider: 'gemini' | 'local'
    如果 provider 是 'gemini' 但失敗 (例如額度用完)，自動切換回 'local'
    """

    # 構建完整的 Prompt (包含 context)
    full_prompt = f"""背景資訊:
角色設定: {context.chars}
世界觀: {context.world}
故事摘要: {context.summary}

指令: {instruction}

請根據上述背景資訊，生成符合的故事內容。"""

    if provider == 'gemini':
        logger.info("🎯 嘗試使用 Google Gemini...")
        try:
            # 嘗試呼叫 Gemini
            return call_gemini(full_prompt, model_name=gemini_model)
        except Exception as e:
            logger.warning(f"⚠️ Gemini 失敗或額度用盡，自動切換至本地模型 ({model})...")
            # 這裡不 return，讓程式往下走，執行本地邏輯

    # --- 本地模型邏輯 (Ollama) ---
    logger.info(f"🏠 使用本地模型: {model}")
    return await call_ollama(model, full_prompt)


# --- API 端點 ---

@app.post("/generate")
async def generate_story(request: GenerateRequest):
    """生成故事內容 (支援混合AI)"""
    try:
        result = await hybrid_generate(
            instruction=request.instruction,
            context=request.context,
            provider=request.provider,
            model=request.context.config.get('model', 'llama3'),
            gemini_model=request.gemini_model
        )

        return {"text": result}

    except Exception as e:
        logger.error(f"生成錯誤: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/assist/world")
async def assist_world_building(request: WorldAssistRequest):
    """世界觀建設助手 (支援混合AI)"""
    try:
        # 根據類別調整 prompt
        if request.category == 'chars':
            system_prompt = "你是一個專業的角色設計師，請根據世界觀設定設計角色。"
        else:
            system_prompt = "你是一個專業的世界觀設計師，請設計世界設定。"

        full_instruction = f"{system_prompt}\n\n{request.instruction}"

        result = await hybrid_generate(
            instruction=full_instruction,
            context=request.context,
            provider=request.provider,
            model=request.context.config.get('model', 'llama3')
        )

        return {"text": result}

    except Exception as e:
        logger.error(f"世界建設錯誤: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/assist/world/batch")
async def assist_world_building_batch(request: WorldAssistRequest):
    """批量世界觀建設 (支援混合AI)"""
    try:
        # 為批量生成添加特殊指令
        batch_instruction = f"{request.instruction}\n\n請生成多個不同的選項，用 --- 分隔每個選項。"

        result = await hybrid_generate(
            instruction=batch_instruction,
            context=request.context,
            provider=request.provider,
            model=request.context.config.get('model', 'llama3')
        )

        return {"text": result}

    except Exception as e:
        logger.error(f"批量世界建設錯誤: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/models")
async def get_available_models():
    """獲取可用的模型 (包括 Ollama 和 Gemini)"""
    models = []

    # 獲取 Ollama 模型
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{OLLAMA_API_URL}/api/tags")

        if response.status_code == 200:
            data = response.json()
            models.extend([model["name"] for model in data.get("models", [])])
    except Exception as e:
        logger.warning(f"無法獲取 Ollama 模型列表: {e}")

    # 添加 Gemini 模型
    if GEMINI_AVAILABLE:
        models.extend(["gemini-2.5-flash", "gemini-lite", "gemini-pro"])  # 添加更多可用模型

    return {"models": models}


# 修復健康檢查的 JSON 結構
@app.get("/")
async def root():
    """健康檢查"""
    return {
        "status": "running",
        "gemini_available": GEMINI_AVAILABLE,
        "ollama_url": OLLAMA_API_URL
    }


if __name__ == "__main__":
    import uvicorn
    print("🚀 啟動 Local Novel Architect Backend")
    print(f"📍 Ollama URL: {OLLAMA_API_URL}")
    print(f"🤖 Gemini 可用: {GEMINI_AVAILABLE}")
    uvicorn.run(app, host="0.0.0.0", port=8000)