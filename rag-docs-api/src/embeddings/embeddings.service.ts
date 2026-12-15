import { GoogleGenAI } from '@google/genai';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmbeddingsService {
  private readonly ai: GoogleGenAI;
  private readonly model = 'gemini-embedding-001';
  private readonly dimensions = 768;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }

    const response = await this.ai.models.embedContent({
      model: this.model,
      contents: texts,
      config: {
        outputDimensionality: this.dimensions,
      },
    });

    const embeddings = response.embeddings ?? [];
    if (embeddings.length !== texts.length) {
      throw new InternalServerErrorException(
        `Expected ${texts.length} embeddings, got ${embeddings.length}`,
      );
    }

    return embeddings.map((item) => {
      if (!item.values) {
        throw new InternalServerErrorException('Empty embedding vector returned');
      }
      return item.values;
    });
  }

  async embedText(text: string): Promise<number[]> {
    const [vector] = await this.embedTexts([text]);
    return vector;
  }
}
