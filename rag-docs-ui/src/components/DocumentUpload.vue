<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
  apiBaseUrl: string;
}>();

const emit = defineEmits<{
  (e: 'uploaded'): void;
}>();

const selectedFile = ref<File | null>(null);
const isUploading = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
  errorMessage.value = '';
  successMessage.value = '';
}

async function handleUpload() {
  if (!selectedFile.value) {
    errorMessage.value = 'Please choose a .txt, .md, or .pdf file first.';
    return;
  }

  isUploading.value = true;
  errorMessage.value = '';
  successMessage.value = '';

  try {
    const formData = new FormData();
    formData.append('file', selectedFile.value);

    const res = await fetch(`${props.apiBaseUrl}/documents`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Upload failed');
    }

    successMessage.value = `Uploaded "${data.document.filename}" (${data.chunkCount} chunks indexed).`;
    selectedFile.value = null;
    emit('uploaded');
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Something went wrong while uploading.';
  } finally {
    isUploading.value = false;
  }
}
</script>

<template>
  <section class="card">
    <h2>1. Upload Document</h2>
    <p class="hint">Supported formats: .pdf, .txt, .md (max 5 MB)</p>

    <div class="upload-row">
      <input
        type="file"
        accept=".pdf,.txt,.md,text/plain,text/markdown,application/pdf"
        :disabled="isUploading"
        @change="onFileChange"
      />
      <button type="button" :disabled="isUploading || !selectedFile" @click="handleUpload">
        {{ isUploading ? 'Indexing...' : 'Upload & Index' }}
      </button>
    </div>

    <p v-if="errorMessage" class="status error">{{ errorMessage }}</p>
    <p v-if="successMessage" class="status success">{{ successMessage }}</p>
  </section>
</template>
