# Ask Your Docs (NestJS + TypeScript + Qdrant + MySQL + Vue 3 RAG)

A Retrieval-Augmented Generation (RAG) document Q&A service. Upload `.pdf`, `.txt`, or `.md` files, and ask questions to receive grounded answers **with source citations**.

---

## Architecture

```text
+------------------+       HTTP / JSON       +-------------------------+
|   Vue 3 + Vite   | ----------------------> |    NestJS API (:3000)   |
|   (rag-docs-ui)  | <---------------------- |     (rag-docs-api)      |
+------------------+                         +------------+------------+
                                                          |
                   +--------------------------------------+--------------------------------------+
                   |                                      |                                      |
                   v                                      v                                      v
        +---------------------+                +---------------------+                +---------------------+
        |   MySQL 9 (:3307)   |                |   Qdrant (:6333)    |                |   Google Gemini     |
        | documents & chunks  |                |  768-dim vectors    |                | embeddings + chat   |
        +---------------------+                +---------------------+                +---------------------+
```

### Ingestion Flow (`POST /documents`)
1. Multer accepts `.pdf`, `.txt`, or `.md` in memory (max 5 MB).
2. Text is extracted (`pdf-parse` for PDFs, UTF-8 decode for text/markdown).
3. `chunkText()` splits text into overlapping chunks (500 chars, 100 overlap).
4. `Document` and `Chunk` metadata rows are saved in MySQL via TypeORM.
5. `gemini-embedding-001` generates 768-dim vectors for each chunk.
6. Vectors + payload (`chunkId`, `documentId`, `filename`, `chunkIndex`, `text`) are upserted into Qdrant.

### Query Flow (`POST /ask`)
1. The user's question is embedded into a 768-dim vector.
2. Qdrant returns the top 4 most similar chunks using Cosine similarity.
3. A grounded prompt instructs `gemini-2.5-flash` to answer **only** from the retrieved chunks and cite sources.
4. Returns `{ question, answer, sources }`.

---

## Tech Stack
- **Backend:** NestJS, TypeScript, TypeORM, Swagger (`@nestjs/swagger`)
- **Metadata DB:** MySQL (Docker on port `3307`)
- **Vector DB:** Qdrant (Docker on port `6333`)
- **AI / Embeddings:** Google Gemini (`gemini-embedding-001` & `gemini-2.5-flash`)
- **Frontend:** Vue 3 (Composition API, `<script setup>`), Vite, TypeScript

---

## Quick Start

### 1. Start Qdrant & MySQL in Docker
```bash
docker compose up -d
```

### 2. Run the NestJS API
```bash
cd rag-docs-api
nvm use
cp .env.example .env
# Add your GEMINI_API_KEY in .env
npm install
npm run start:dev
```
- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- Qdrant Dashboard: `http://localhost:6333/dashboard`

### 3. Run the Vue 3 Frontend
```bash
cd rag-docs-ui
nvm use
npm install
npm run dev
```
Open the Vite URL printed in the terminal (usually `http://localhost:5173`).

---

## Running Tests
```bash
cd rag-docs-api
nvm use
npm test
```

---

## Future Improvements
- Authentication & per-user document isolation (JWT)
- Streaming LLM responses (Server-Sent Events)
- Recursive/token-aware chunking and hybrid search + re-ranking
- Automated RAG evaluation pipeline (RAGAS / golden Q&A set)
- Cloud deployment (AWS ECS/Fargate + RDS + managed Qdrant)
