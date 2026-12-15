# Ask Your Docs — Complete Study & Interview Guide

Everything we built, every architectural decision, and detailed Interview Q&A so you can explain this project confidently from memory.

---

## Part 1: Project Architecture & 2-Minute Pitch

> **2-Minute Explanation (Rehearse This Out Loud):**
> "I built **Ask Your Docs**, a Retrieval-Augmented Generation (RAG) service using **NestJS + TypeScript** on the backend, **MySQL** for relational metadata, **Qdrant** as the vector database, **Google Gemini** for embeddings and answer generation, and a **Vue 3** frontend.
>
> On the ingestion side (`POST /documents`), Multer accepts a PDF or text file in memory, `pdf-parse` extracts the text, and my custom sliding-window `chunkText` function splits it into 500-character chunks with 100-character overlap. I store the document and chunk metadata in MySQL via TypeORM, generate 768-dimensional embeddings via `gemini-embedding-001`, and upsert the vectors plus payload into Qdrant.
>
> On the query side (`POST /ask`), I embed the user's question with the same model, query Qdrant using Cosine similarity for the top 4 chunks, and pass only those chunks into a grounded prompt for `gemini-2.5-flash`—instructing it to say *'I don't know'* if the answer isn't in the context—and return the answer along with source citations."

---

## Part 2: Core RAG & AI Interview Questions (From Your Plan)

### Q1. What is RAG and why use it instead of fine-tuning?
**Answer:**
- **RAG (Retrieval-Augmented Generation)** retrieves relevant facts from external documents at query time and injects them into the LLM's prompt.
- **Why RAG over fine-tuning:**
  1. **Freshness:** Adding or updating a document takes seconds (just re-index chunks)—no expensive model retraining.
  2. **Citations & Grounding:** We know *exact* source documents and chunk IDs, reducing hallucinations.
  3. **Cost & Privacy:** Fine-tuning teaches style/format, not reliable factual recall; RAG keeps private docs in your own database and sends only top-K snippets.

### Q2. How did you choose your chunk size and overlap?
**Answer:**
- I started with **500 characters (~100–125 tokens)** and **100 characters of overlap (20%)** in `src/documents/utils/chunk-text.ts`.
- **Why chunk at all?** Whole documents exceed embedding focus—compressing 20 pages into one vector blurs topics together. Smaller chunks keep each vector focused on one idea.
- **Why overlap?** If a sentence spans the boundary of chunk 0 and chunk 1, a 100-char overlap ensures neither chunk loses the full thought.
- **Tradeoff:** Too small = missing context; too large = noisy retrieval and higher token cost. In production, I'd upgrade from character slicing to **recursive character/sentence splitting** or token-based splitting (`tiktoken`).

### Q3. What are embeddings, and how does similarity search work?
**Answer:**
- An **embedding** is a dense array of floating-point numbers (here **768 dimensions** from `gemini-embedding-001`) representing the *semantic meaning* of text.
- Similar meanings point in similar directions in vector space—so *"get back into my account"* matches *"forgot your password"* even with zero keyword overlap.
- **Similarity search** embeds the question using the *same* model and asks Qdrant to find the nearest vectors using **Cosine similarity** (measuring the angle between vectors) via an **HNSW** (Hierarchical Navigable Small World) index in milliseconds.

### Q4. How do you reduce hallucinations in your answers?
**Answer:**
1. **Strict grounding prompt** (`src/ask/ask.service.ts`): Explicitly instructs the LLM to answer *only* from the provided context sources and reply *"I don't know based on the provided documents"* if the answer isn't there.
2. **Short-circuit empty retrieval:** If Qdrant returns 0 chunks, we return *"I don't know"* immediately without even calling the LLM.
3. **Source citations:** Every answer returns `sources` (`filename`, `chunkId`, `score`, `text`) so the user can verify every claim.

---

## Part 3: NestJS, TypeORM & Database Interview Questions

### Q5. Why NestJS? How does it compare to Express and Laravel?
**Answer:**
- **Express** is minimal and unopinionated—you build folder structure, DI, validation, and Swagger yourself.
- **NestJS** runs on top of Express by default, adding TypeScript, modular architecture, decorators, built-in Dependency Injection, and first-class Swagger/testing.
- **Compared to Laravel:** Very similar philosophy. NestJS `@Module()` is like a Laravel Service Provider, `@Controller()` + Pipes/Guards map to Laravel Controllers + FormRequests/Middleware, `@Injectable()` Services hold business logic, and TypeORM Repositories work like Eloquent/Repository classes.

### Q6. What is Dependency Injection (DI) in NestJS?
**Answer:**
- Classes decorated with `@Injectable()` (like `DocumentsService`, `EmbeddingsService`, `VectorService`, `AskService`) are registered in a module's `providers`.
- Instead of manually doing `new EmbeddingsService()`, NestJS's IoC container instantiates them (as singletons by default) and injects them into constructors.
- **Benefits:** Loose coupling and easy unit testing—in `ask.service.spec.ts`, we swapped real `EmbeddingsService` and `VectorService` with Jest mocks without touching `AskService`.
- **Module encapsulation:** Services are private to their module unless listed in `exports` and imported by another module.

### Q7. Why MySQL for metadata and a separate vector store (Qdrant)?
**Answer:**
- **MySQL** handles structured relational data (`documents`, `chunks` tables, `AUTO_INCREMENT` IDs, `CASCADE` deletes, sorting/listing documents) using B-Tree indexes.
- **Qdrant** handles high-dimensional ANN (HNSW) vector similarity search, which SQL `LIKE` or standard indexes cannot do semantically or efficiently at scale.
- They link via `chunk.id` (used as the Qdrant point ID) and `documentId`.

### Q8. Explain the `Document` and `Chunk` TypeORM relationship and `synchronize: true`.
**Answer:**
- **One-to-Many / Many-to-One:** One `Document` has many `Chunk`s (`@OneToMany`), and each `Chunk` belongs to one `Document` (`@ManyToOne` + `@JoinColumn({ name: 'documentId' })` with `onDelete: 'CASCADE'`).
- Deleting a `Document` automatically deletes all of its `Chunk` rows.
- **`synchronize: true`** auto-creates/updates tables in local dev, **never** in production (use versioned TypeORM migrations in production to avoid accidental column drops/data loss).

### Q9. How do you keep MySQL and Qdrant in sync if an error happens during upload?
**Answer:**
- In `DocumentsService.createFromUpload()`, we save `Document` and `Chunk` rows in MySQL first (to get auto-generated `chunk.id`s), then run Gemini embedding + Qdrant upsert inside a `try / catch`.
- If Gemini or Qdrant fails, the `catch` block deletes `savedDoc.id` (cascading to `chunks`), preventing orphan records in MySQL.

### Q10. Why `ConfigModule.forRoot({ isGlobal: true })` and `TypeOrmModule.forRootAsync()`?
**Answer:**
- `isGlobal: true` makes `ConfigService` available in every module without re-importing `ConfigModule`.
- `forRootAsync()` with `inject: [ConfigService]` and `useFactory` ensures NestJS waits until `.env` is loaded before connecting to MySQL.

### Q11. Why did `mysql2` need `allowPublicKeyRetrieval: true`?
**Answer:**
- Modern MySQL uses `caching_sha2_password` auth. Over a non-TLS localhost Docker connection, `mysql2` blocks RSA public-key retrieval by default for security; enabling `allowPublicKeyRetrieval: true` in `extra` fixes local Docker dev, whereas in production you enable TLS/SSL.

### Q12. How does file upload & PDF parsing work in `DocumentsController` / `DocumentsService`?
**Answer:**
- `@UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))` uses Multer's memory storage, giving us `file.buffer` without writing temp files to disk.
- We validate `mimetype` (`text/plain`, `text/markdown`, `application/pdf`) upfront to fail fast with `400 Bad Request`.
- For PDFs, `new PDFParse({ data: file.buffer })` extracts text via `getText()`, and `finally { await parser.destroy(); }` guarantees worker/memory cleanup even if parsing throws.

### Q13. How would you scale, evaluate, and improve this system? *(Plan Questions #8, #9, #10)*
**Answer:**
- **Scaling:** Move ingestion/chunking/embedding to an async background queue (BullMQ + Redis) so large PDFs don't block HTTP requests; add horizontal NestJS instances behind a load balancer; use managed Qdrant + RDS MySQL; cache frequent queries in Redis.
- **Evaluation:** Build a golden Q&A test set (10–50 questions with expected answers and source docs) and measure **retrieval precision/recall** (did Qdrant fetch the right chunk?) and **answer faithfulness/correctness** (using LLM-as-a-judge or RAGAS).
- **Next features:** JWT auth + per-user document isolation, streaming answers via SSE, hybrid search (BM25 keyword + vector) + cross-encoder re-ranking, and OCR for scanned PDFs.
