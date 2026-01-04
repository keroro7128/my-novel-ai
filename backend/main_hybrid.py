import os
import time
import json
import logging
import httpx
import asyncio
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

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

    current_dir = pathlib.Path(__file__).parent
    env_path = current_dir.parent / ".env.local"

    if env_path.exists():
        print(f"正在載入環境變數檔案: {env_path}")
        load_dotenv(dotenv_path=env_path)
    else:
        print(f"⚠️ 找不到環境變數檔案: {env_path}，嘗試載入當前目錄的 .env.local")
        load_dotenv(".env.local")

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

OLLAMA_API_URL = "http://localhost:11434"

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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

print(f"GEMINI_AVAILABLE 狀態: {GEMINI_AVAILABLE}")


# --- Pydantic Models ---
class SummarizeRequest(BaseModel):
    text: str
    model: str = "llama3"


class ConsistencyRequest(BaseModel):
    draft: str
    summary: str
    model: str = "llama3"

class AnalyzeRequest(BaseModel):
    project_id: str
    context: ContextData

class ContextData(BaseModel):
    chars: str
    world: str
    summary: str
    config: Dict[str, Any]
    references: Optional[List[Dict[str, Any]]] = []

class GenerateRequest(BaseModel):
    project_id: str
    instruction: str
    provider: str = "local"
    gemini_model: Optional[str] = "gemini-1.5-flash"
    context: ContextData

class GenerateVariationsRequest(BaseModel):
    project_id: str
    instruction: str
    provider: str = "local"
    gemini_model: Optional[str] = "gemini-1.5-flash"
    context: ContextData

class JudgeVariationsRequest(BaseModel):
    project_id: str
    instruction: str
    variations: List[str]
    provider: str = "local"
    gemini_model: Optional[str] = "gemini-1.5-flash"
    context: ContextData

class RefineRequest(BaseModel):
    instruction: str
    provider: str = "local"
    model: str = "llama3"

class WorldAssistRequest(BaseModel):
    project_id: str
    category: str
    instruction: str
    provider: str = "local"
    context: ContextData

# --- Context & Helper Functions ---

MAX_SUMMARY_CHARS = 800000  # Approx 200k tokens
MAX_CHARS_WORLD_CHARS = 100000 # Approx 25k tokens

def manage_context_size(context: ContextData) -> str:
    """Truncates context to fit within a reasonable limit, implementing a sliding window for the summary."""
    truncated_summary = context.summary
    if len(truncated_summary) > MAX_SUMMARY_CHARS:
        logger.warning(f"Truncating summary from {len(context.summary)} to {MAX_SUMMARY_CHARS} characters.")
        truncated_summary = f"...(story summary truncated)...\n{context.summary[-MAX_SUMMARY_CHARS:]}"

    truncated_chars = context.chars
    if len(truncated_chars) > MAX_CHARS_WORLD_CHARS:
        logger.warning(f"Truncating chars from {len(context.chars)} to {MAX_CHARS_WORLD_CHARS} characters.")
        truncated_chars = f"{context.chars[:MAX_CHARS_WORLD_CHARS]}\n...(character descriptions truncated)..."

    truncated_world = context.world
    if len(truncated_world) > MAX_CHARS_WORLD_CHARS:
        logger.warning(f"Truncating world from {len(context.world)} to {MAX_CHARS_WORLD_CHARS} characters.")
        truncated_world = f"{context.world[:MAX_CHARS_WORLD_CHARS]}\n...(world description truncated)..."

    return f"""Background Information:
Character Settings: {truncated_chars}
World Settings: {truncated_world}
Story Summary so far: {truncated_summary}
"""

# --- Core AI Call Functions ---

def call_gemini(prompt: str, model_name: str = 'gemini-1.5-flash') -> str:
    """Calls the Google Gemini API."""
    if not GEMINI_AVAILABLE:
        raise Exception("Gemini API is not available.")
    try:
        logger.info(f"🔄 Calling Gemini API with model: {model_name}")
        model = genai.GenerativeModel(model_name)
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"❌ Gemini API error: {e}")
        raise

async def call_ollama(model: str, prompt: str) -> str:
    """Calls the local Ollama API."""
    try:
        logger.info(f"🔄 Calling Ollama model: {model}")
        async with httpx.AsyncClient(timeout=300.0) as client:
            response = await client.post(
                f"{OLLAMA_API_URL}/api/generate",
                json={"model": model, "prompt": prompt, "stream": False}
            )
        response.raise_for_status()
        return response.json().get("response", "")
    except httpx.HTTPStatusError as e:
        logger.error(f"❌ Ollama API HTTP error: {e.response.text}")
        raise HTTPException(status_code=e.response.status_code, detail=f"Ollama API Error: {e.response.text}")
    except Exception as e:
        logger.error(f"❌ Ollama API error: {e}")
        raise HTTPException(status_code=500, detail=f"Ollama Error: {str(e)}")

async def hybrid_generate(instruction: str, context: ContextData, provider: str = 'local', model: str = 'llama3', gemini_model: str = 'gemini-1.5-flash') -> str:
    """Orchestrates AI content generation with context management and provider fallback."""
    context_prompt = manage_context_size(context)
    full_prompt = f"{context_prompt}\nInstruction: {instruction}\n\nBased on the background and instruction provided, generate the next part of the story."

    if provider == 'gemini':
        logger.info("🎯 Attempting to use Google Gemini...")
        try:
            # Use asyncio.to_thread to run the synchronous call_gemini in a separate thread
            return await asyncio.to_thread(call_gemini, full_prompt, model_name=gemini_model)
        except Exception:
            logger.warning(f"⚠️ Gemini failed, falling back to local model ({model})...")

    logger.info(f"🏠 Using local model: {model}")
    return await call_ollama(model, full_prompt)

# --- API Endpoints ---
@app.post("/summarize")
async def summarize_text(req: SummarizeRequest):
    sys = "You are a precise summary assistant."
    prompt = f"Please summarize the following novel passage into a 50-100 word plot summary, preserving key character names and events:\n\n{req.text}"
    text = await call_ollama(req.model, prompt)
    return {"text": text}


@app.post("/analyze/consistency")
async def analyze_consistency(req: ConsistencyRequest):
    sys = "You are a strict logical editor responsible for checking the coherence of a novel."
    prompt = f"""
    Historical Plot Summary (Memory):
    {req.summary}

    Latest Draft:
    {req.draft}

    Please check if the latest draft contradicts the historical plot (e.g., a character who has died reappears, location errors, personality inconsistencies).
    If there are no contradictions, reply "Logically consistent." If there are, please point out the specific contradictions.
    """
    text = await call_ollama(req.model, prompt)
    return {"text": text}


@app.post("/analyze/relationships")
async def analyze_relationships(req: AnalyzeRequest):
    model = req.context.config.get("model", "llama3")
    context = req.context

    system_prompt = "You are a precise data analyst. Your task is to extract a character relationship graph from the novel's settings."
    prompt = f"""
    The following are the character settings:
    {context.chars}

    The following is a plot summary:
    {context.summary}

    Please analyze the interpersonal relationships between the main characters.

    Please return a pure JSON object in the following format:
    {{
        "nodes": ["Character A", "Character B", "Character C"],
        "links": [
            {{ "source": "Character A", "target": "Character B", "label": "Friend" }},
            {{ "source": "Character B", "target": "Character C", "label": "Hostile" }}
        ]
    }}

    Rules:
    1. The nodes array should only contain character names.
    2. The links array describes relationships; source and target must be names from the nodes.
    3. Use brief terms for the label (e.g., friend, enemy, mentor, lover).
    4. Return only the JSON, with no other Markdown markers or text.
    """

    try:
        response_text = await call_ollama(model, prompt)
        # Clean up the JSON
        cleaned_json = response_text.replace("```json", "").replace("```", "").strip()
        data = json.loads(cleaned_json)

        # Simple structure validation
        if "nodes" in data and "links" in data:
            return data
        else:
            raise ValueError("Invalid JSON structure")

    except Exception as e:
        logger.error(f"Relationship analysis failed: {e}")
        # Return a simple fallback to avoid breaking the frontend
        return {
            "nodes": ["Failed to load"],
            "links": []
        }

@app.post("/generate_variations")
async def generate_story_variations(request: GenerateVariationsRequest):
    """Generates three different variations of the next chapter in parallel."""
    logger.info(f"Received request to generate 3 variations for instruction: '{request.instruction[:70]}...'")

    variation_instructions = [
        f"Following the user's instruction, write the next part of the story. Instruction: '{request.instruction}'",
        f"Take an unexpected turn. Introduce a surprising element or conflict based on the instruction: '{request.instruction}'",
        f"Focus on the main character's internal monologue and emotional state, guided by the instruction: '{request.instruction}'"
    ]
    model = request.context.config.get('model', 'llama3')

    tasks = [
        hybrid_generate(inst, request.context, request.provider, model, request.gemini_model)
        for inst in variation_instructions
    ]

    try:
        results = await asyncio.gather(*tasks, return_exceptions=True)
        variations = [str(r) if not isinstance(r, Exception) else f"Error: {r}" for r in results]
        logger.info(f"Successfully generated {len(variations)} variations.")
        return {"variations": variations}
    except Exception as e:
        logger.error(f"Failed to generate variations: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate variations: {str(e)}")

@app.post("/judge_variation")
async def judge_story_variation(request: JudgeVariationsRequest):
    """Uses an AI model to judge which of the three variations is the best."""
    logger.info("Received request to judge story variations.")

    formatted_variations = "".join([f"<variation_{i+1}>\n{var}\n</variation_{i+1}>\n\n" for i, var in enumerate(request.variations)])

    judge_instruction = f"""You are a professional literary editor. Evaluate three story drafts based on the user's instruction and story context.

Original Instruction: "{request.instruction}"

Three Variations:
{formatted_variations}
Analyze for relevance, creativity, and coherence. Your final output MUST be a JSON object with two keys:
- "best_variation_index": An integer (1, 2, or 3).
- "justification": A brief explanation (2-3 sentences) for your choice.

Example:
{{
  "best_variation_index": 2,
  "justification": "Variation 2 best captured the emotional tension requested, while also introducing a compelling plot twist."
}}

Provide your judgment now.
"""
    model = request.context.config.get('model', 'llama3')

    try:
        raw_judgment = await hybrid_generate(judge_instruction, request.context, request.provider, model, request.gemini_model)
        logger.info(f"Received raw judgment from AI: {raw_judgment}")

        json_start = raw_judgment.find('{')
        json_end = raw_judgment.rfind('}') + 1
        if json_start == -1 or json_end == 0:
            raise ValueError("AI judgment did not contain a valid JSON object.")

        json_string = raw_judgment[json_start:json_end]
        judgment_data = json.loads(json_string)

        if "best_variation_index" not in judgment_data or "justification" not in judgment_data:
            raise ValueError("AI judgment JSON is missing required keys.")

        best_index = int(judgment_data["best_variation_index"]) - 1
        if not (0 <= best_index < len(request.variations)):
            raise ValueError(f"AI returned an invalid variation index: {best_index + 1}")

        return {
            "best_variation_index": best_index,
            "justification": judgment_data["justification"],
            "selected_variation": request.variations[best_index]
        }
    except (json.JSONDecodeError, ValueError, KeyError) as e:
        logger.error(f"Failed to parse or validate AI judgment: {e}. Raw response: {raw_judgment}")
        raise HTTPException(status_code=500, detail=f"AI judge returned an invalid response: {e}")
    except Exception as e:
        logger.error(f"Failed to judge variations: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"An unexpected error occurred during judgment: {str(e)}")


@app.post("/generate")
async def generate_story(request: GenerateRequest):
    """(Legacy) Generate story content directly."""
    try:
        result = await hybrid_generate(
            request.instruction, request.context, request.provider,
            request.context.config.get('model', 'llama3'), request.gemini_model
        )
        return {"text": result}
    except Exception as e:
        logger.error(f"Generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assist/world")
async def assist_world_building(request: WorldAssistRequest):
    """World-building assistant."""
    system_prompt = "You are a professional character designer." if request.category == 'chars' else "You are a professional world-building designer."
    full_instruction = f"{system_prompt}\n\n{request.instruction}"
    try:
        result = await hybrid_generate(
            full_instruction, request.context, request.provider,
            request.context.config.get('model', 'llama3')
        )
        return {"text": result}
    except Exception as e:
        logger.error(f"World-building error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/models")
async def get_available_models():
    """Get available models from Ollama and Gemini."""
    models = []
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{OLLAMA_API_URL}/api/tags")
        if response.status_code == 200:
            models.extend([m["name"] for m in response.json().get("models", [])])
    except Exception as e:
        logger.warning(f"Could not fetch Ollama models: {e}")
    if GEMINI_AVAILABLE:
        models.extend(["gemini-1.5-flash", "gemini-pro"])
    return {"models": models}

@app.get("/")
async def root():
    """Health check."""
    return {"status": "running", "gemini_available": GEMINI_AVAILABLE, "ollama_url": OLLAMA_API_URL}

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting Local Novel Architect Backend")
    print(f"📍 Ollama URL: {OLLAMA_API_URL}")
    print(f"🤖 Gemini Available: {GEMINI_AVAILABLE}")
    uvicorn.run(app, host="0.0.0.0", port=8000)
