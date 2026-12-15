import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QdrantClient } from '@qdrant/js-client-rest';

export interface ChunkVectorPoint {
  id: number;
  vector: number[];
  payload: {
    chunkId: number;
    documentId: number;
    filename: string;
    chunkIndex: number;
    text: string;
  };
}

@Injectable()
export class VectorService implements OnModuleInit {
  private readonly client: QdrantClient;
  private readonly collectionName: string;
  private readonly vectorSize = 768;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>(
      'QDRANT_URL',
      'http://localhost:6333',
    );
    this.collectionName = this.configService.get<string>(
      'QDRANT_COLLECTION',
      'rag_docs_chunks',
    );
    this.client = new QdrantClient({ url });
  }

  async onModuleInit(): Promise<void> {
    await this.ensureCollection();
  }

  async ensureCollection(): Promise<void> {
    const { collections } = await this.client.getCollections();
    const exists = collections.some((c) => c.name === this.collectionName);

    if (!exists) {
      await this.client.createCollection(this.collectionName, {
        vectors: {
          size: this.vectorSize,
          distance: 'Cosine',
        },
      });
    }
  }

  async upsertChunks(points: ChunkVectorPoint[]): Promise<void> {
    if (points.length === 0) {
      return;
    }

    await this.client.upsert(this.collectionName, {
      wait: true,
      points,
    });
  }

  async search(vector: number[], limit = 4) {
    const result = await this.client.query(this.collectionName, {
      query: vector,
      limit,
      with_payload: true,
    });
    return result.points;
  }
}
