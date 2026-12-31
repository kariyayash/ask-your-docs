import { createHash } from 'node:crypto';
import type {} from 'multer';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PDFParse } from 'pdf-parse';
import { Repository } from 'typeorm';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorService } from '../vector/vector.service';
import { Chunk } from './entities/chunk.entity';
import { Document } from './entities/document.entity';
import { chunkText } from './utils/chunk-text';

export interface UploadDocumentResult {
  document: Document;
  chunkCount: number;
  extractedLength: number;
  preview: string;
}

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(Chunk)
    private readonly chunkRepository: Repository<Chunk>,
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorService: VectorService,
  ) {}

  async createFromUpload(
    file: Express.Multer.File,
  ): Promise<UploadDocumentResult> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const allowedMimeTypes = ['text/plain', 'application/pdf', 'text/markdown'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type: ${file.mimetype}. Only .txt, .md, and .pdf are allowed.`,
      );
    }

    const contentHash = createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    const existing = await this.documentRepository.findOne({
      where: { contentHash },
    });
    if (existing) {
      throw new ConflictException(
        `Duplicate file: "${existing.filename}" has already been uploaded.`,
      );
    }

    const text = await this.extractText(file);
    if (!text.trim()) {
      throw new BadRequestException(
        'Could not extract any text from the uploaded file.',
      );
    }

    const textChunks = chunkText(text);

    const doc = this.documentRepository.create({
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      contentHash,
    });
    const savedDoc = await this.documentRepository.save(doc);

    try {
      const chunkEntities = textChunks.map((content, index) =>
        this.chunkRepository.create({
          chunkIndex: index,
          content,
          documentId: savedDoc.id,
        }),
      );
      const savedChunks = await this.chunkRepository.save(chunkEntities);

      const vectors = await this.embeddingsService.embedTexts(textChunks);

      await this.vectorService.upsertChunks(
        savedChunks.map((chunk, index) => ({
          id: chunk.id,
          vector: vectors[index],
          payload: {
            chunkId: chunk.id,
            documentId: savedDoc.id,
            filename: savedDoc.filename,
            chunkIndex: chunk.chunkIndex,
            text: chunk.content,
          },
        })),
      );

      return {
        document: savedDoc,
        chunkCount: savedChunks.length,
        extractedLength: text.length,
        preview: text.slice(0, 200),
      };
    } catch (error) {
      await this.documentRepository.delete(savedDoc.id);
      throw error;
    }
  }

  async extractText(file: Express.Multer.File): Promise<string> {
    if (file.mimetype === 'application/pdf') {
      const parser = new PDFParse({ data: file.buffer });
      try {
        const result = await parser.getText();
        return result.text;
      } finally {
        await parser.destroy();
      }
    }

    return file.buffer.toString('utf-8');
  }

  async findAll(): Promise<Document[]> {
    return this.documentRepository.find({
      order: { createdAt: 'DESC' },
    });
  }
}
