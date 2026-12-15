<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AskPanel from './components/AskPanel.vue';
import DocumentUpload from './components/DocumentUpload.vue';

interface DocItem {
  id: number;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const documents = ref<DocItem[]>([]);
const listError = ref('');

async function fetchDocuments() {
  listError.value = '';
  try {
    const res = await fetch(`${apiBaseUrl}/documents`);
    if (!res.ok) {
      throw new Error('Could not load documents');
    }
    documents.value = await res.json();
  } catch (err) {
    listError.value =
      err instanceof Error ? err.message : 'Failed to load documents';
  }
}

onMounted(fetchDocuments);
</script>

<template>
  <main class="container">
    <header class="header">
      <h1>Ask Your Docs</h1>
      <p>Upload PDFs or text files and ask questions with source-cited answers.</p>
    </header>

    <div class="grid">
      <div class="left-col">
        <DocumentUpload :api-base-url="apiBaseUrl" @uploaded="fetchDocuments" />

        <section class="card">
          <h2>Uploaded Documents ({{ documents.length }})</h2>
          <p v-if="listError" class="status error">{{ listError }}</p>
          <p v-else-if="documents.length === 0" class="hint">
            No documents uploaded yet.
          </p>
          <ul v-else class="doc-list">
            <li v-for="doc in documents" :key="doc.id">
              <span>{{ doc.filename }}</span>
              <small>{{ (doc.size / 1024).toFixed(1) }} KB</small>
            </li>
          </ul>
        </section>
      </div>

      <div class="right-col">
        <AskPanel :api-base-url="apiBaseUrl" />
      </div>
    </div>
  </main>
</template>

<style>
:root {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1e293b;
  background: #f8fafc;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

.container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 2rem 1.25rem;
}

.header {
  margin-bottom: 1.5rem;
}

.header h1 {
  margin: 0 0 0.25rem;
  font-size: 1.85rem;
}

.header p {
  margin: 0;
  color: #475569;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 1.25rem;
  align-items: start;
}

@media (max-width: 820px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.left-col {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 1.25rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.15rem;
}

.hint {
  color: #64748b;
  font-size: 0.9rem;
  margin: 0 0 0.75rem;
}

.upload-row,
.ask-form {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.ask-form input {
  flex: 1;
  min-width: 220px;
  padding: 0.55rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.95rem;
}

button {
  background: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.55rem 1rem;
  font-weight: 600;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.status {
  margin: 0.75rem 0 0;
  font-size: 0.9rem;
}

.status.error {
  color: #dc2626;
}

.status.success {
  color: #16a34a;
}

.doc-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.doc-list li {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  background: #f1f5f9;
  border-radius: 6px;
  font-size: 0.9rem;
}

.answer-box {
  margin-top: 1.25rem;
  border-top: 1px solid #e2e8f0;
  padding-top: 1rem;
}

.answer-box h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}

.answer-text {
  white-space: pre-wrap;
  line-height: 1.55;
  margin: 0 0 1rem;
}

.sources h4 {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
  color: #334155;
}

.sources ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.source-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 0.75rem;
}

.source-meta {
  display: flex;
  gap: 0.75rem;
  font-size: 0.8rem;
  color: #475569;
  margin-bottom: 0.35rem;
}

.source-snippet {
  margin: 0;
  font-size: 0.85rem;
  color: #334155;
  white-space: pre-wrap;
}
</style>
