import { GoogleGenAI } from '@google/genai';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorService } from '../vector/vector.service';

export interface RetrievedChunk {
  chunkId: number;
  documentId: number;
  filename: string;
  chunkIndex: number;
  score: number;
  text: string;
}

export interface AskResponse {
  question: string;
  answer: string;
  sources: RetrievedChunk[];
}

@Injectable()
export class AskService {
  private readonly ai: GoogleGenAI;
  private readonly chatModel = 'gemini-3.5-flash-lite';

  constructor(
    private readonly configService: ConfigService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorService: VectorService,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async retrieve(question: string, limit = 4): Promise<RetrievedChunk[]> {
    const trimmed = question?.trim();
    if (!trimmed) {
      throw new BadRequestException('Question is required');
    }

    const queryVector = await this.embeddingsService.embedText(trimmed);
    const points = await this.vectorService.search(queryVector, limit);

    return points.map((point) => {
      const payload = (point.payload ?? {}) as Record<string, unknown>;
      return {
        chunkId: Number(payload.chunkId ?? point.id),
        documentId: Number(payload.documentId ?? 0),
        filename: String(payload.filename ?? 'unknown'),
        chunkIndex: Number(payload.chunkIndex ?? 0),
        score: Number(point.score ?? 0),
        text: String(payload.text ?? ''),
      };
    });
  }

  async ask(question: string): Promise<AskResponse> {
    const sources = await this.retrieve(question, 4);

    if (sources.length === 0) {
      return {
        question,
        answer: "I don't know. No relevant documents have been uploaded yet.",
        sources: [],
      };
    }

    const contextBlock = sources
      .map(
        (s, idx) =>
          `[Source ${idx + 1} | ${s.filename} | chunk #${s.chunkId}]\n${s.text}`,
      )
      .join('\n\n');

    const prompt = [
      'You are a helpful document Q&A assistant.',
      'Answer the user question using ONLY the provided context sources below.',
      'If the answer is not present in the provided sources, reply with: "I don\'t know based on the provided documents."',
      'Cite the source numbers (e.g. [Source 1]) when stating facts.',
      '',
      'Context:',
      contextBlock,
      '',
      `Question: ${question}`,
    ].join('\n');

    const response = await this.ai.models.generateContent({
      model: this.chatModel,
      contents: prompt,
    });

    return {
      question,
      answer:
        response.text?.trim() ||
        "I don't know based on the provided documents.",
      sources,
    };
  }
}
