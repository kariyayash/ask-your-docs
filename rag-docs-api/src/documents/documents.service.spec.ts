import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorService } from '../vector/vector.service';
import { DocumentsService } from './documents.service';
import { Chunk } from './entities/chunk.entity';
import { Document } from './entities/document.entity';

describe('DocumentsService', () => {
  let service: DocumentsService;

  const mockDocumentRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    find: jest.fn(),
  };

  const mockChunkRepo = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockEmbeddings = {
    embedTexts: jest.fn(),
  };

  const mockVector = {
    upsertChunks: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: getRepositoryToken(Document),
          useValue: mockDocumentRepo,
        },
        {
          provide: getRepositoryToken(Chunk),
          useValue: mockChunkRepo,
        },
        {
          provide: EmbeddingsService,
          useValue: mockEmbeddings,
        },
        {
          provide: VectorService,
          useValue: mockVector,
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
  });

  it('throws ConflictException when uploading a duplicate file', async () => {
    mockDocumentRepo.findOne.mockResolvedValue({
      id: 1,
      filename: 'notes.txt',
      contentHash: 'existing-hash',
    });

    const file = {
      originalname: 'notes-copy.txt',
      mimetype: 'text/plain',
      size: 12,
      buffer: Buffer.from('hello world!'),
    } as Express.Multer.File;

    await expect(service.createFromUpload(file)).rejects.toThrow(
      ConflictException,
    );
    expect(mockDocumentRepo.save).not.toHaveBeenCalled();
    expect(mockEmbeddings.embedTexts).not.toHaveBeenCalled();
  });

  it('saves contentHash and indexes unique files', async () => {
    mockDocumentRepo.findOne.mockResolvedValue(null);
    mockDocumentRepo.create.mockImplementation((dto) => ({ id: 10, ...dto }));
    mockDocumentRepo.save.mockImplementation(async (doc) => doc);
    mockChunkRepo.create.mockImplementation((dto) => ({ id: 100, ...dto }));
    mockChunkRepo.save.mockImplementation(async (chunks) => chunks);
    mockEmbeddings.embedTexts.mockResolvedValue([[0.1, 0.2]]);
    mockVector.upsertChunks.mockResolvedValue(undefined);

    const file = {
      originalname: 'notes.txt',
      mimetype: 'text/plain',
      size: 12,
      buffer: Buffer.from('hello world!'),
    } as Express.Multer.File;

    const result = await service.createFromUpload(file);

    expect(result.document.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.chunkCount).toBe(1);
    expect(mockVector.upsertChunks).toHaveBeenCalledTimes(1);
  });
});
