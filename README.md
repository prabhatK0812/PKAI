<div align="center">

<img src="./client/public/artificial-intelligence.png" alt="Prabhat.ai Logo" width="88" height="88" />

# Prabhat.ai (`PK.ai`) — Full-Stack AI SaaS & RAG Workspace

**A production-oriented AI SaaS platform unifying content generation, generative image editing, community sharing, and a Retrieval-Augmented Generation (RAG) Resume Intelligence engine.**

[![React](https://img.shields.io/badge/React-19.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-26.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.1-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-pgvector-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-AI_%2B_Embeddings-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Clerk](https://img.shields.io/badge/Clerk-Auth_%26_Billing-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)](https://clerk.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media_AI-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)

[Why Prabhat.ai?](#-why-prabhatai--the-problem-it-solves) • [Architecture](#-system-architecture) • [RAG Deep Dive](#-rag-pipeline-how-resume-intelligence-works) • [Features](#-core-features--capabilities) • [Tech Stack](#️-tech-stack) • [API Reference](#-api-reference) • [Setup](#-local-setup--installation)

</div>

---

## 🎯 Why Prabhat.ai? & The Problem It Solves

Modern creators, developers, and job seekers juggle **5–6 disconnected subscriptions**—one tool for writing, another for blog SEO titles, another for image generation/editing, and yet another for resume feedback. Furthermore, most "AI Resume Chat" demos suffer from two major engineering flaws:
1. **Hallucination & Context Loss:** Stuffing raw PDFs into generic chat prompts without semantic retrieval causes the model to invent skills or lose track of specific project details.
2. **Brittle LLM Integrations:** Relying on a single model endpoint or unguarded SDK wrapper fails under real-world `429` (rate limit) and `503` (model overload) spikes.

### Project Goal & What Makes This Better

**Goal:** Build a single, cohesive, full-stack AI SaaS workspace with **real production engineering patterns**—vector search, batched embeddings, fault-tolerant API fallbacks, subscription-tier access control, and persistent user history.

| Dimension | Typical Wrapper App | **Prabhat.ai (`PK.ai`)** |
| :--- | :--- | :--- |
| **Resume Q&A** | Sends entire PDF repeatedly in every prompt | **True RAG pipeline**: LangChain chunking + `gemini-embedding-2` + **Neon `pgvector` cosine similarity** |
| **Hallucination Control** | Open-ended generation | **Top-3 retrieved context grounding** with strict anti-hallucination prompt constraints |
| **Embedding Efficiency** | Sequential per-chunk API calls (hits rate limits) | **Single `batchEmbedContents` call** per resume upload |
| **API Reliability** | Crashes on first `429` or `503` | **`fetchWithRetry` + automatic multi-model fallback** (`gemini-3-flash-preview` → `gemini-3.6-flash` → `gemini-flash-latest`) |
| **Access & Monetization** | Static login or no tiering | **Clerk RBAC + Plan Gating** (`Free` with 10 tracked credits vs. `Premium` unlocked tools) |
| **UX & Polish** | Single static theme | **Persistent Dark/Light mode**, Markdown rendering, toast feedback, auto-scrolling chat, and Community gallery |

---

## 🏗 System Architecture

Prabhat.ai separates client presentation, authentication/billing enforcement, multi-provider AI orchestration, and hybrid relational + vector persistence into clean layers.

```mermaid
flowchart TB
    subgraph Client ["Frontend — React 19 + Vite 7 + Tailwind CSS v4"]
        UI["Pages: Home, Dashboard, AI Tools, Community"]
        Theme["ThemeContext (Dark / Light + localStorage)"]
        ClerkClient["Clerk React SDK (JWT Bearer Token + Protect)"]
    end

    subgraph Server ["Backend — Node.js + Express 5 REST API"]
        ClerkMW["Clerk Express Middleware (clerkMiddleware + requireAuth)"]
        PlanMW["Custom Auth Middleware (Free Usage Quota & Plan Check)"]
        AIController["aiController.js (7 AI Endpoints + fetchWithRetry)"]
        UserController["userController.js (Creations & Community Likes)"]
        Multer["Multer Disk Upload (Images & PDFs up to 5MB)"]
    end

    subgraph Providers ["External AI & Media Services"]
        Gemini["Google Gemini API (Text, Embeddings, Model Fallback)"]
        ClipDrop["ClipDrop API (Text-to-Image Buffer)"]
        Cloudinary["Cloudinary AI (Hosting, BG Removal, Gen Remove)"]
        ClerkAPI["Clerk Backend (User Metadata & Plan State)"]
    end

    subgraph DB ["Neon Serverless PostgreSQL + pgvector"]
        CreationsTbl[("creations table - articles, titles, images, reviews, likes")]
        VectorsTbl[("resume_chunks table - text chunks + vector embeddings")]
    end

    UI --> ClerkClient
    ClerkClient -->|"Authorization: Bearer JWT"| ClerkMW
    ClerkMW --> PlanMW
    PlanMW --> AIController
    PlanMW --> UserController
    Multer --> AIController
    PlanMW <-->|"Read/Update free_usage"| ClerkAPI
    AIController <-->|"REST + Retry/Fallback"| Gemini
    AIController -->|"Generate Image"| ClipDrop
    AIController -->|"Upload & Transform"| Cloudinary
    AIController <--> CreationsTbl
    AIController <-->|"Batch Insert & Cosine Search"| VectorsTbl
    UserController <--> CreationsTbl
```

---

## 🧠 RAG Pipeline: How Resume Intelligence Works

The **Resume Reviewer & Chat with Resume** module (`/ai/review-resume`) implements a two-phase Retrieval-Augmented Generation architecture backed by **PostgreSQL `pgvector`**.

### Phase 1 — Document Ingestion, Chunking & Batch Vector Indexing

```mermaid
sequenceDiagram
    actor User
    participant FE as "ReviewResume.jsx"
    participant API as "Express (/api/ai/resume-review)"
    participant PDF as "pdf-parse + LangChain"
    participant Gem as "Gemini API"
    participant DB as "Neon PostgreSQL (pgvector)"

    User->>FE: Upload PDF Resume (max 5MB)
    FE->>API: POST multipart/form-data + Clerk JWT
    API->>API: Verify Premium Plan & File Size
    API->>PDF: Extract text via pdf-parse
    PDF->>PDF: RecursiveCharacterTextSplitter (chunkSize=1000, overlap=200)
    API->>DB: DELETE previous resume_chunks for user_id
    API->>Gem: batchEmbedContents (gemini-embedding-2) in ONE request
    Gem-->>API: Return 3072-dim embedding vectors
    API->>DB: INSERT chunks + vectors into resume_chunks
    API->>Gem: Generate full structured review (gemini-3-flash-preview)
    Gem-->>API: Strengths, Weaknesses & Improvements
    API->>DB: Save review into creations (type='resume-review')
    API-->>FE: Return review + enable RAG Chat UI
```

### Phase 2 — Semantic Vector Retrieval & Grounded Q&A

```mermaid
flowchart LR
    Q["User Question: e.g. Tell me about the AI project"] --> Embed["Embed Query via gemini-embedding-2:embedContent"]
    Embed --> Vec["Query Vector (3072-dim)"]
    Vec --> Search["pgvector Cosine Similarity Search - Top 3 Chunks for user_id"]
    Search --> Chunks["Top-3 Relevant Resume Chunks"]
    Chunks --> Prompt["Augmented Anti-Hallucination Prompt (Context + Question)"]
    Prompt --> LLM["fetchWithRetry (up to 5 attempts)"]
    LLM --> Ans["Grounded Markdown Answer in Chat UI"]
```

### Fault-Tolerant AI Gateway (`fetchWithRetry`)

Direct Gemini REST integration avoids SDK wrapper hangs on large resume payloads and automatically recovers from transient `429` (rate-limit) or `503` (server overload) responses:

```mermaid
flowchart TD
    Start["Send POST to Primary Model (gemini-3-flash-preview)"] --> Check{"HTTP 200?"}
    Check -->|Yes| Success["Return AI Response"]
    Check -->|429 or 503| RetryCheck{"Retries Left?"}
    RetryCheck -->|Yes| Switch["Switch Model: gemini-3.6-flash or gemini-flash-latest"]
    Switch --> Wait["Wait 2s Backoff"] --> Start
    RetryCheck -->|No| ErrorMsg["Return User-Friendly Error (Overloaded or Rate Limit)"]
```

---

## ✨ Core Features & Capabilities

| Module | Route | Plan Tier | How It Works Under the Hood |
| :--- | :--- | :--- | :--- |
| **✍️ AI Article Writer** | `/ai/write-article` | Free (10 credits) / Premium | Generates long-form articles using Gemini (`max_tokens = length * 2.5`, `temperature: 0.7`) and persists history in Neon DB. |
| **#️⃣ Blog Title Generator** | `/ai/blog-titles` | Free (10 credits) / Premium | Produces creative blog titles (`temperature: 0.8`, `max_tokens: 1500`) across categories with usage tracking in Clerk metadata. |
| **🎨 AI Image Generator** | `/ai/generate-images` | Authenticated | Supports 7+ visual styles (`Realistic`, `Ghibli`, `Anime`, `Cartoon`, `Fantasy`, `3D`, `Portrait`); generates via **ClipDrop API**, encodes to Base64, and hosts on **Cloudinary**. |
| **🧼 Background Removal** | `/ai/remove-background` | **Premium** | Accepts image uploads via Multer and applies Cloudinary's `background_removal` transformation, storing results in `creations`. |
| **✂️ Object Removal** | `/ai/remove-object` | **Premium** | Uploads image to Cloudinary and applies Generative Remove (`gen_remove:<object>`) to erase unwanted objects cleanly. |
| **📄 Resume Review + RAG Chat** | `/ai/review-resume` | **Premium** | Parses PDF (`<=5MB`), chunks with LangChain, indexes `gemini-embedding-2` vectors in `pgvector`, generates review, and unlocks real-time vector-grounded chat. |
| **🌐 Community Showcase** | `/ai/community` | Authenticated | Displays published AI image creations (`publish = true`) with real-time like/unlike toggling persisted in PostgreSQL `text[]`. |
| **📊 Creator Dashboard** | `/ai` | Authenticated | Displays total creations count, active Clerk subscription tier (`Free` / `Premium`), and expandable creation history. |
| **🌗 Dark / Light Mode** | Global | All Users | Custom `ThemeContext` synchronizing `dark` class, `data-theme`, and `localStorage` (`pkai-theme`). |

---

## 🗄 Database Design (Hybrid Auth + Relational + Vector)

Authentication and subscription state live in **Clerk**, while creations and vector embeddings live in **Neon Serverless PostgreSQL** with the `vector` (`pgvector`) extension enabled:

```mermaid
erDiagram
    CLERK_USER {
        string id PK "Clerk User ID (user_...)"
        string plan "free | premium (Clerk Billing)"
        json privateMetadata "Tracks free_usage counter (0-10)"
    }

    CREATIONS {
        serial id PK "Auto-increment ID"
        text user_id FK "Clerk User ID"
        text prompt "User prompt"
        text content "Generated Markdown or Cloudinary URL"
        text type "article | blog-title | image | resume-review"
        boolean publish "Visible in Community gallery"
        text_array likes "Array of Clerk user IDs"
        timestamp created_at "Creation timestamp"
    }

    RESUME_CHUNKS {
        serial id PK "Auto-increment ID"
        varchar user_id FK "Clerk User ID"
        text content "1000-char chunk (200-char overlap)"
        vector embedding "3072-dim vector (gemini-embedding-2)"
    }

    CLERK_USER ||--o{ CREATIONS : "owns"
    CLERK_USER ||--o{ RESUME_CHUNKS : "indexes"
```

---

## 🛠️ Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React `19.1`, Vite `7.1`, Tailwind CSS `4.1`, React Router `7.7`, Axios, Lucide React, React Markdown, React Hot Toast |
| **Authentication & Billing** | Clerk (`@clerk/clerk-react`, `@clerk/express`) — JWT session verification, `<Protect>` components, plan gating, `privateMetadata` quota tracking |
| **Backend** | Node.js (`26.x`), Express `5.1`, Multer `2.0` (multipart uploads), CORS, dotenv |
| **AI & RAG** | Google Gemini API (`gemini-3-flash-preview`, `gemini-3.6-flash`, `gemini-flash-latest`, `gemini-embedding-2`), LangChain `@langchain/textsplitters`, `pdf-parse`, OpenAI SDK (Gemini OpenAI-compat endpoint) |
| **Media & Image AI** | ClipDrop Text-to-Image API, Cloudinary (`v2` SDK — hosting, `background_removal`, `gen_remove`) |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) + `pgvector` extension |

---

## 📡 API Reference

All `/api/ai/*` and `/api/user/*` endpoints are protected by Clerk's `requireAuth()` and custom `auth` middleware.

<details>
<summary><b>Click to view all REST API endpoints</b></summary>

### AI Endpoints (`/api/ai`)
| Method | Endpoint | Middleware | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/generate-article` | `auth` | Generate article with token budget based on requested word length |
| `POST` | `/api/ai/generate-blog-title` | `auth` | Generate blog title ideas from topic/category prompt |
| `POST` | `/api/ai/generate-image` | `auth` | Generate image via ClipDrop API and upload to Cloudinary |
| `POST` | `/api/ai/remove-image-background` | `upload.single('image')`, `auth` | Remove image background via Cloudinary *(Premium)* |
| `POST` | `/api/ai/remove-image-object` | `upload.single('image')`, `auth` | Erase specified object from image via Cloudinary *(Premium)* |
| `POST` | `/api/ai/resume-review` | `upload.single('resume')`, `auth` | Parse PDF, chunk & index embeddings in `pgvector`, return AI critique *(Premium)* |
| `POST` | `/api/ai/chat-with-resume` | `auth` | Semantic cosine search on `resume_chunks` + grounded Q&A *(Premium)* |

### User & Community Endpoints (`/api/user`)
| Method | Endpoint | Middleware | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/user/get-user-creations` | `auth` | Fetch logged-in user's creations sorted by newest first |
| `GET` | `/api/user/get-published-creations` | `auth` | Fetch all community-published creations (`publish = true`) |
| `POST` | `/api/user/toggle-like-creations` | `auth` | Like or unlike a published creation |

</details>

---

## 📂 Project Structure

```text
PKAI/
├── client/                          # Frontend (React 19 + Vite + Tailwind v4)
│   ├── public/
│   │   └── artificial-intelligence.png
│   ├── src/
│   │   ├── assets/                  # Icons, sample showcase images & tool configs
│   │   ├── components/              # Navbar, Sidebar, Hero, AiTools, Plan, CreationItem, Footer
│   │   ├── context/
│   │   │   └── ThemeContext.jsx     # Persistent Dark/Light theme provider
│   │   ├── pages/                   # Home, Layout, Dashboard, WriteArticle, BlogTitles,
│   │   │                            # GenerateImages, RemoveBackground, RemoveObject,
│   │   │                            # ReviewResume (Critique + RAG Chat), Community
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/                          # Backend (Express 5 + Neon pgvector + AI Integrations)
│   ├── configs/
│   │   ├── db.js                    # Neon serverless SQL client
│   │   ├── cloudinary.js            # Cloudinary v2 configuration
│   │   └── multer.js                # Multipart file upload middleware
│   ├── controllers/
│   │   ├── aiController.js          # All 7 AI endpoints + RAG pipeline + fetchWithRetry
│   │   └── userController.js        # User creations & community like toggling
│   ├── middlewares/
│   │   └── auth.js                  # Clerk plan check & free_usage quota middleware
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   └── userRoutes.js
│   ├── init_db.js                   # pgvector extension & resume_chunks initialization
│   ├── server.js                    # Express entry point
│   └── package.json
└── README.md
```

---

## ⚡ Local Setup & Installation

### Prerequisites
- **Node.js `20.19+` / `26.x`** (configured as `"26.x"` for Vercel deployment)
- **Neon PostgreSQL** database (with `pgvector` support)
- API keys for **Clerk**, **Google Gemini**, **ClipDrop**, and **Cloudinary**

### 1. Clone the Repository
```bash
git clone https://github.com/prabhatK0812/PKAI.git
cd PKAI
```

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
```

Create `server/.env`:
```env
PORT=3000
DATABASE_URL=your_neon_postgres_connection_string
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
GEMINI_API_KEY=your_google_gemini_api_key
CLIPDROP_API_KEY=your_clipdrop_api_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Initialize PostgreSQL tables (`pgvector` extension, `creations`, and `resume_chunks` with `vector(3072)` for `gemini-embedding-2`):
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS creations (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL,
  publish BOOLEAN DEFAULT false,
  likes TEXT[] DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resume_chunks (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  embedding vector(3072)
);
```

Start the backend server:
```bash
npm run server
# Running on http://localhost:3000
```

### 3. Frontend Setup (`client/`)
```bash
cd ../client
npm install
```

Create `client/.env`:
```env
VITE_BASE_URL=http://localhost:3000
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

Start the Vite dev server:
```bash
npm run dev
# Running on http://localhost:5173
```

---

## 🚀 Future Roadmap

- [ ] **Multi-Document Resume Sessions** — Store and switch between multiple uploaded resumes per user instead of overwriting previous chunks
- [ ] **Hybrid Search (BM25 + Vector)** — Combine PostgreSQL full-text search with `pgvector` cosine similarity for exact keyword + semantic matching
- [ ] **ATS Score Breakdown & Job Description Matcher** — Compare resume embeddings against target JD embeddings for skill-gap scoring
- [ ] **Streaming SSE Responses** — Stream LLM token output directly to the React UI for sub-second perceived latency

---

<div align="center">

Built with precision by **Prabhat Kumar** • [GitHub](https://github.com/prabhatK0812/PKAI)

</div>
