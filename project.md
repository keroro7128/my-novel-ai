# Local Novel Architect (LNA) - Complete Project Documentation

## Overview
**Local Novel Architect (LNA)** is a comprehensive AI-powered writing assistant designed specifically for novel creation and world-building. It combines local AI inference (via Ollama) with cloud API capabilities (Google Gemini) to provide maximum flexibility, speed, and quality for creative writing.

## Project Architecture

### Frontend Stack
- **Framework**: React 19.2.3 with TypeScript 5.8.2
- **Styling**: Tailwind CSS with custom dark theme
- **Build Tool**: Vite 6.2.0
- **UI Library**: Lucide React (icons)
- **Typography**: Google Fonts (Noto Sans TC for UI, Noto Serif TC for novel text)
- **Key Components**:
  - \App.tsx\ - Main application shell
  - \components/ProjectSelector.tsx\ - Project management and selection
  - \components/Writer.tsx\ - Primary writing interface with AI assistance
  - \components/WorldBibleEditor.tsx\ - World-building and setting editor
  - \components/Sidebar.tsx\ - Navigation and project overview
  - \components/Dashboard.tsx\ - Project statistics and quick actions
  - \components/ReferenceManager.tsx\ - External document management
  - \components/SettingsEditor.tsx\ - Project configuration
  - \components/ForceGraph.tsx\ - Character relationship visualization
  - \services/ollamaService.ts\ - Backend API communication layer
  - \services/storageService.ts\ - LocalStorage persistence

### Backend Stack
- **Framework**: Python FastAPI (main_hybrid.py)
- **Server**: Uvicorn
- **Core Dependencies**:
  - \google-generativeai==0.3.2\ - Google Gemini API integration
  - \httpx==0.25.2\ - Async HTTP client for Ollama communication
  - \python-dotenv==1.0.0\ - Environment variable management
  - \pydantic==2.5.0\ - Data validation
  - \astapi==0.104.1\ - Web framework
  - \uvicorn[standard]==0.24.0\ - ASGI server

### AI Architecture (Hybrid System)
LNA supports both local and cloud-based AI models:
1. **Local Inference** (Ollama-based):
   - Direct communication with local Ollama instance (http://localhost:11434)
   - Default models: llama3, mistral, gemma, etc.
   - Complete privacy and full control
   - Unlimited usage without API costs

2. **Cloud Inference** (Google Gemini):
   - Direct Google Generative AI API integration
   - Models: gemini-2.5-flash, gemini-lite, gemini-pro
   - Higher quality responses for complex tasks
   - Requires API key from Google AI Studio

3. **Automatic Fallback**:
   - Seamless switching between providers via UI
   - If Gemini fails, automatically falls back to Ollama
   - Transparent to user experience

## Key Features

### 1. AI-Assisted Writing
- **Story Generation**: Context-aware paragraph generation with instruction-based prompts
- **Batch Generation**: Create multiple story variations or character scenarios simultaneously
- **Template System**: 100+ pre-configured story prompts organized into 5 categories:
  - Conflict & Combat (20+ scenarios)
  - Emotional Interactions (20+ scenarios)
  - Mystery & Twists (18+ scenarios)
  - Daily Life (19+ scenarios)
  - High-Stakes Turns (18+ scenarios)
- **Tag-Based Prompt Enhancement**: Select multiple story elements that get injected into the AI prompt
- **Smart Tag Distribution**: Different behavior for single vs. batch generation to avoid repetition

### 2. Character Management
- Full character profile creation and editing
- Character relationship tracking and visualization
- AI-powered character gap suggestions
- Batch character generation with customizable parameters
- Force-directed graph visualization of character relationships

### 3. World-Building Tools
- Dedicated world editor for setting and environment creation
- Stage-based world development system
- AI-assisted world generation with environmental understanding
- Relationship mapping between characters and world elements
- Visual Knowledge Graph for relationship analysis

### 4. Project Management
- Multi-project support with isolated contexts
- Project-wide settings and configuration
- Reference document management for maintaining external resources
- Project metadata and tracking

### 5. AI Quality Control
- **Consistency Checker**: Analyzes drafts for logical inconsistencies
- **Style Refiner**: Transforms rough ideas into polished style guides
- **Context Inspector**: Visual debugging tool showing exact AI prompts
- **Dynamic Model Selection**: Switch between AI providers mid-project

## Data Structure

### Project Configuration
\\\	ypescript
{
  id: string;
  title: string;
  genre: string;
  style: string;
  tone: string;
  targetAudience: string;
  synopsis: string;
  writingGoals: string;
  styleGuide?: string;
}
\\\

### Project Storage
Files are stored in localStorage under project-specific keys:
- \chars.md\ - Character database (JSON)
- \world.md\ - World settings and stages (JSON)
- \summary.md\ - Project summary and metadata
- \drafts/\ - Story chapter drafts

### AI Provider Configuration
Located in \.env.local\:
\\\
GEMINI_API_KEY=<your-gemini-api-key>
OLLAMA_API_URL=http://localhost:11434
\\\

## Setup and Usage

### Prerequisites
1. **Node.js** (v18+)
2. **Python 3.8+**
3. **Ollama** (for local AI) - Download from https://ollama.ai
4. **Google Generative AI API Key** - Get from https://makersuite.google.com/app/apikey

### Installation

1. **Frontend Setup**:
   \\\ash
   npm install
   npm run dev
   \\\
   Runs on http://localhost:5173

2. **Backend Setup**:
   \\\ash
   cd backend
   pip install -r requirements_hybrid.txt
   python main_hybrid.py
   \\\
   Runs on http://localhost:8000

3. **Configuration**:
   - Copy \.env.example\ to \.env.local\
   - Add your GEMINI_API_KEY to \.env.local\
   - Ensure Ollama is running locally

### Runtime Behavior

**Startup Sequence**:
1. Frontend loads React application
2. Fetches available models from backend (\/models\ endpoint)
3. Initializes local storage for project data
4. Displays ProjectSelector or existing project context
5. Backend initializes Ollama and Gemini connections

**Model Detection**:
- Ollama models: Auto-detected from local Ollama instance
- Gemini models: Available if API key is configured
- Fallback models provided if backend is unavailable

**Request Flow**:
1. Frontend constructs request with context data
2. Sends to backend with specified AI provider
3. Backend routes to Ollama or Gemini API
4. Returns generated content to frontend
5. Frontend stores draft in localStorage and displays

## Backend API Endpoints

### Core Generation
- \POST /generate\ - Story/chapter generation
- \POST /refine\ - Style refinement
- \POST /summarize\ - Text summarization
- \POST /analyze/consistency\ - Consistency checking

### World Building
- \POST /assist/world\ - Single item generation
- \POST /assist/world/batch\ - Batch item generation
- \POST /analyze/gaps\ - Suggest missing characters
- \POST /analyze/stages\ - Suggest story stages
- \POST /analyze/relationships\ - Extract character relationships

### Model Management
- \GET /models\ - List available models (local + cloud)
- \GET /\ - Health check and Gemini availability status

## AI Model Parameters

### Ollama (Local)
- **Temperature**: 0.7-0.85 (creative but controlled)
- **Top P**: 0.9 (diverse sampling)
- **Presence Penalty**: 1.2 (avoid repetition in batch)
- **Timeout**: 5 minutes (300,000ms)

### Gemini (Cloud)
- **Model**: gemini-2.5-flash (default), gemini-lite, gemini-pro
- **Temperature**: Auto (optimized by Google)
- **Timeout**: 5 minutes (300,000ms)

## Implementation Details

### Feature Implementations

#### 1. Hybrid AI Engine
**File**: \ackend/main_hybrid.py\

The hybrid system uses a unified dispatch pattern:
\\\python
def call_gemini(model, prompt):
    # Dynamic model selection based on request
    # Automatic retry with Ollama on failure
    pass

def generate_story(request):
    if request.provider == "gemini":
        return call_gemini(request.gemini_model, prompt)
    else:
        return call_ollama(request.model, prompt)
\\\

**Features**:
- Explicit environment variable loading for API keys
- Provider selection at request level
- Fallback chain: Gemini  Ollama  Mock Data
- Comprehensive startup logging and validation

#### 2. Dynamic Model Switching
**Files**: \components/Writer.tsx\, \services/ollamaService.ts\

Users can switch between:
- **Local Models**: Ollama instances (unlimited, free)
- **Cloud Models**: Google Gemini (high quality, paid)

**UI Controls**:
- Provider toggle in Writer toolbar
- Model dropdown populated from backend
- Real-time status indicator

#### 3. Smart Tag Injection System
**File**: \components/Writer.tsx\

The tag system intelligently enhances prompts:
- **Single Generation**: All selected tags  included in prompt
- **Batch Generation**: Tags as pool items  distributed across results

**Tag Categories** (100+ items):
- Conflict & Combat (20 scenarios)
- Emotional Interactions (20 scenarios)
- Mystery & Twists (18 scenarios)
- Daily Life (19 scenarios)
- High-Stakes Turns (18 scenarios)

#### 4. Character Relationship Visualization
**File**: \components/ForceGraph.tsx\

Canvas-based force-directed graph:
- Positions nodes based on repulsion/attraction forces
- Renders relationships as labeled edges
- Interactive (zoom, pan support)
- Real-time updates from AI analysis

#### 5. Context Inspector
**File**: \components/Writer.tsx\

Debug panel showing:
- System prompt sent to AI
- Project memory (character/world context)
- External references loaded
- Raw AI response
- Provider and model used

### Critical Fixes Applied

#### Environment Variable Loading (Latest)
**Issue**: Python backend couldn't load \.env.local\ with relative paths
**Solution**: 
\\\python
import pathlib
current_dir = pathlib.Path(__file__).parent
env_path = current_dir.parent / ".env.local"
load_dotenv(dotenv_path=env_path)
\\\

#### Batch Generation Diversity
**Issue**: AI ignored count parameter and copied results
**Solution**:
- Increased temperature to 0.85
- Added presence_penalty 1.2
- Top_p set to 0.9
- Strengthened prompt engineering

#### Type Safety in Request Models
**Issue**: Missing provider/model fields in requests
**Solution**: Added optional \provider\ and \gemini_model\ fields to all request Pydantic models

## Common Operations

### Starting the Application
1. **Terminal 1 - Frontend**:
   \\\ash
   npm run dev
   \\\

2. **Terminal 2 - Backend**:
   \\\ash
   cd backend && python main_hybrid.py
   \\\

3. **Terminal 3 - Ollama** (if needed):
   \\\ash
   ollama serve
   \\\

4. **Open Browser**: http://localhost:5173

### Creating a New Project
1. Click "�s�رM��" on startup screen
2. Fill in title, genre, style
3. Confirm - project created with default settings
4. Start writing immediately

### Writing with AI Assistance
1. Enter instruction or select story tags
2. Choose AI provider (Local or Gemini)
3. Click "�ͦ�" to generate content
4. Review and edit generated text
5. Click "�O�s" to save to project

### Managing Characters
1. Navigate to "����Ϯ��]" tab
2. Click "�s�W����" or "AI�ͦ�"
3. For batch generation:
   - Enter template preferences
   - Specify count (2-5 recommended)
   - AI generates diverse characters

### Building Your World
1. Open "�@���[�s�边" tab
2. Edit world settings directly
3. Click "AI �X�g" to enhance descriptions
4. View character relationships in "���Y��"

### Checking Consistency
1. Open existing draft
2. Click "�ˬd�@�P��" button
3. Review AI feedback for:
   - Timeline inconsistencies
   - Character behavior conflicts
   - World rule violations
4. Make corrections as needed

### Managing External References
1. Click "�ѦҤ��m" tab
2. Upload TXT/MD files (character sheets, outlines, etc.)
3. References auto-included in AI context
4. Manually remove when no longer needed

## Troubleshooting

### Backend Connection Failed
**Symptom**: "��ݥ��s�u" mock data appears
**Solutions**:
1. Ensure \python main_hybrid.py\ is running
2. Check port 8000 is not in use
3. Verify Python dependencies: \pip install -r requirements_hybrid.txt\

### Gemini Not Available
**Symptom**: Gemini models don't appear in dropdown
**Solutions**:
1. Check \.env.local\ has valid \GEMINI_API_KEY\
2. Verify API key at https://makersuite.google.com/app/apikey
3. Check backend startup logs for " Gemini API �w�t�m"
4. If key is invalid, backend shows " ����� GEMINI_API_KEY"

### Generation Timeout
**Symptom**: "�ͦ��W��" alert after 5 minutes
**Solutions**:
1. For local Ollama: use faster model (mistral instead of llama3)
2. For Gemini: check API rate limits
3. Reduce instruction length
4. Check backend console for errors

### Slow Performance
**Symptom**: UI feels sluggish
**Solutions**:
1. Close Context Inspector (DOM updates)
2. Limit character count for relationship visualization
3. Use smaller Ollama models (3B/7B instead of 13B)
4. Reduce batch generation count

## Performance Benchmarks

### Generation Speed (Avg)
| Task | Ollama (13B) | Gemini | Notes |
|------|--------------|--------|-------|
| Single paragraph | 30-60s | 2-5s | Ollama varies by hardware |
| Batch chars (5x) | 3-5min | 10-20s | Parallel for Gemini |
| Consistency check | 20-40s | 3-8s | Context dependent |
| Style refinement | 15-30s | 2-5s | Faster for cloud |

### Memory Usage
- Frontend: ~150MB (React + state)
- Backend (idle): ~200MB (Python + FastAPI)
- Ollama (running): ~4-8GB (model dependent)
- Gemini: Minimal (API-only)

## Best Practices

1. **Save Regularly**: Use "�O�s��Z" often (5-10 min intervals)
2. **Use Tags**: Enhance AI output quality with specific scenario tags
3. **Iterate**: Don't expect perfect first generation - refine with follow-up prompts
4. **Check Context**: Use Context Inspector when output seems off-topic
5. **Mix Providers**: Use Gemini for quality, Ollama for quick ideation
6. **Reference Management**: Keep project references minimal and relevant

## Complete Change Log

### Phase 1: Foundation (Initial Setup)
- **Initialization**: Created basic React structure with Sidebar, Dashboard, Writer, and World Bible editors.
- **Mocking**: Implemented \storageService\ to simulate the specialized file structure.
- **UI**: Applied dark mode aesthetic suitable for long writing sessions.
- **Localization**: Translated entire UI to Traditional Chinese (zh-TW).

### Phase 2: Core Features (Project Management)
- **Feature**: Implemented \SettingsEditor\ to allow modifying Project Configuration.
- **Architecture**: Implemented strict Project Isolation with ProjectSelector "Lobby".
- **Feature**: Added "Reference Manager" to upload and manage external text files.
- **Component**: Added \CreateProjectModal\ for improved project creation UX.

### Phase 3: AI Integration - Local (Ollama)
- **Backend**: Fully integrated Python backend with Ollama auto-detection.
- **Endpoints**: Implemented \/generate\, \/refine\, \/summarize\, \/analyze/consistency\.
- **Feature**: Added "AI Refine Style" to expand rough ideas into full style guides.
- **Feature**: Added "Consistency Check" to detect logic errors using AI.

### Phase 4: Advanced Features
- **Feature**: **Context Inspector** - Eye icon in Writer shows exact AI prompts.
- **Style**: **Typography Overhaul** - Google Fonts for professional Chinese reading.
- **Feature**: **Visual Knowledge Graph** - Force-directed graph for character relationships.
- **Component**: Added \ForceGraph\ with HTML5 Canvas rendering.

### Phase 5: Quality & Diversity
- **Fix**: **Role Batch Generation Bug** - AI now respects count with:
  - Higher temperature (0.85)
  - Presence penalty (1.2)
  - Top_p (0.9)
  - Improved prompt engineering
- **Feature**: **Editable World Bible** - Direct editing of world settings.
- **Feature**: **World Generation Mode** - Separate AI mode for environmental instructions.

### Phase 6: Template System
- **Feature**: **Smart Tag Injection** - 100+ story scenarios across 5 categories:
  - Conflict & Combat (20 scenarios)
  - Emotional Interactions (20 scenarios)
  - Mystery & Twists (18 scenarios)
  - Daily Life (19 scenarios)
  - High-Stakes Turns (18 scenarios)
- **Logic**: Differentiated behavior for single vs batch generation.

### Phase 7: Cloud Integration (Current)
- **Feature**: **Hybrid AI Backend** - Added \main_hybrid.py\ supporting:
  - Local Ollama (unlimited, free)
  - Google Gemini (high quality, paid)
  - Automatic fallback chain
- **Feature**: **Dynamic Model Switching** - Updated \Writer.tsx\ and \ollamaService.ts\:
  - Real-time model detection
  - User selection UI
  - Per-request provider specification
- **Configuration**: Added environment variable support with \.env.local\
- **Architecture**: Enhanced type definitions in \	ypes.ts\ with comprehensive interfaces
- **Dependencies**: Updated React 19.2.3, Vite 6.2.0, TypeScript 5.8.2, and dependencies
- **Fix**: **Environment Variable Loading** - Resolved Python \python-dotenv\ path issues:
  - Explicit parent directory resolution
  - Comprehensive startup logging
  - API key validation
- **Status**: Gemini models fully integrated and selectable in UI

## Repository Structure

\\\
local-novel-architect/
 frontend files (root level)
    App.tsx
    index.tsx
    types.ts
    index.html
    tsconfig.json
    vite.config.ts
    package.json
 components/
    Writer.tsx (main writing interface)
    WorldBibleEditor.tsx (world-building)
    ProjectSelector.tsx (project management)
    ReferenceManager.tsx (document management)
    ForceGraph.tsx (visualization)
    SettingsEditor.tsx (configuration)
    Sidebar.tsx (navigation)
    Dashboard.tsx (overview)
    Button.tsx (reusable button)
    CreateProjectModal.tsx (UI modal)
 services/
    ollamaService.ts (AI API client)
    storageService.ts (localStorage persistence)
 backend/
    main_hybrid.py (FastAPI application)
    main.py (legacy, Ollama-only)
    requirements_hybrid.txt
 .env.local (API keys, DO NOT commit)
 .env.example (template)
 project.md (this file)
 README.md
\\\

## Dependencies Summary

### Frontend (package.json)
\\\json
{
  "dependencies": {
    "react": "^19.2.3",
    "react-dom": "^19.2.3",
    "lucide-react": "^0.561.0"
  },
  "devDependencies": {
    "typescript": "~5.8.2",
    "vite": "^6.2.0",
    "@vitejs/plugin-react": "^5.0.0",
    "@types/node": "^22.14.0"
  }
}
\\\

### Backend (requirements_hybrid.txt)
\\\
fastapi==0.104.1
uvicorn[standard]==0.24.0
httpx==0.25.2
python-dotenv==1.0.0
google-generativeai==0.3.2
pydantic==2.5.0
\\\

## API Quick Reference

### Writer API
| Function | Provider | Input | Output |
|----------|----------|-------|--------|
| \generateStory()\ | local/gemini | instruction | story text |
| \summarizeText()\ | local/gemini | text | summary |
| \
efineStyle()\ | local/gemini | ideas | style guide |
| \checkConsistency()\ | local/gemini | draft + summary | feedback |

### World API
| Endpoint | Method | Purpose |
|----------|--------|---------|
| \/assist/world\ | POST | Single item generation |
| \/assist/world/batch\ | POST | Batch generation (5+ items) |
| \/analyze/gaps\ | POST | Suggest missing characters |
| \/analyze/stages\ | POST | Suggest story stages |
| \/analyze/relationships\ | POST | Extract character relationships |

### Model API
| Endpoint | Method | Returns |
|----------|--------|---------|
| \GET /models\ | GET | Available models (Ollama + Gemini) |
| \GET /\ | GET | Health check + Gemini availability |

## Support & Debugging

### Enable Debug Logging
In browser console:
\\\javascript
// Check available models
fetch('http://localhost:8000/models').then(r => r.json()).then(console.log)

// Check backend health
fetch('http://localhost:8000/').then(r => r.json()).then(console.log)
\\\

### Common Error Messages
- **"��ݥ��s�u"**  Backend not running
- **"�ͦ��W��"**  AI response took >5 minutes
- **"�L�k�s���� Gemini API"**  Invalid API key or network issue
- **" Google Generative AI SDK ���w��"**  Missing \google-generativeai\ package

### Getting Help
1. Check backend startup logs for configuration errors
2. Use Context Inspector to verify AI prompts
3. Try switching to Ollama if Gemini fails
4. Verify API key and internet connection

## Future Roadmap

- [ ] Vector database integration (RAG for larger World Bibles)
- [ ] File System Access API for direct file editing
- [ ] Project export/import (PDF, DOCX, Markdown)
- [ ] Collaborative editing features
- [ ] Version control for drafts
- [ ] Fine-tuned models for specific genres
- [ ] Real-time collaborative writing
- [ ] TTS for proofreading

---

**Last Updated**: 2026�~1��4�� | **Version**: 0.1.0 (Beta with Hybrid AI) | **Status**: Fully Functional
