<script setup lang="ts">
import { ref } from 'vue';

interface SourceChunk {
  chunkId: number;
  documentId: number;
  filename: string;
  chunkIndex: number;
  score: number;
  text: string;
}

interface AskResponse {
  question: string;
  answer: string;
  sources: SourceChunk[];
}

const props = defineProps<{
  apiBaseUrl: string;
}>();

const question = ref('');
const isAsking = ref(false);
const errorMessage = ref('');
const result = ref<AskResponse | null>(null);

async function handleAsk() {
  const trimmed = question.value.trim();
  if (!trimmed) {
    errorMessage.value = 'Please enter a question.';
    return;
  }

  isAsking.value = true;
  errorMessage.value = '';

  try {
    const res = await fetch(`${props.apiBaseUrl}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: trimmed }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to get an answer');
    }

    result.value = data;
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Something went wrong while asking.';
  } finally {
    isAsking.value = false;
  }
}
</script>

<template>
  <section class="card">
    <h2>2. Ask Your Docs</h2>

    <form class="ask-form" @submit.prevent="handleAsk">
      <input
        v-model="question"
        type="text"
        placeholder="Ask a question about your uploaded documents..."
        :disabled="isAsking"
      />
      <button type="submit" :disabled="isAsking || !question.trim()">
        {{ isAsking ? 'Thinking...' : 'Ask' }}
      </button>
    </form>

    <p v-if="errorMessage" class="status error">{{ errorMessage }}</p>

    <div v-if="result" class="answer-box">
      <h3>Answer</h3>
      <p class="answer-text">{{ result.answer }}</p>

      <div v-if="result.sources.length" class="sources">
        <h4>Sources ({{ result.sources.length }})</h4>
        <ul>
          <li v-for="src in result.sources" :key="src.chunkId" class="source-item">
            <div class="source-meta">
              <strong>{{ src.filename }}</strong>
              <span>Chunk #{{ src.chunkId }}</span>
              <span>Score: {{ src.score.toFixed(3) }}</span>
            </div>
            <p class="source-snippet">{{ src.text }}</p>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
