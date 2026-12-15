import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorService } from '../vector/vector.service';
import { AskService } from './ask.service';

describe('AskService', () => {
  let service: AskService;
  const mockEmbeddings = {
    embedText: jest.fn(),
  };
  const mockVector = {
    search: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AskService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test-gemini-key'),
          },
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

    service = module.get<AskService>(AskService);
  });

  it('throws BadRequestException when question is empty', async () => {
    await expect(service.retrieve('   ')).rejects.toThrow(BadRequestException);
  });

  it('returns mapped retrieved chunks from Qdrant', async () => {
    mockEmbeddings.embedText.mockResolvedValue([0.1, 0.2, 0.3]);
    mockVector.search.mockResolvedValue([
      {
        id: 1,
        score: 0.92,
        payload: {
          chunkId: 1,
          documentId: 2,
          filename: 'sample.txt',
          chunkIndex: 0,
          text: 'NestJS is a progressive Node.js framework.',
        },
      },
    ]);

    const result = await service.retrieve('What is NestJS?');

    expect(mockEmbeddings.embedText).toHaveBeenCalledWith('What is NestJS?');
    expect(result).toEqual([
      {
        chunkId: 1,
        documentId: 2,
        filename: 'sample.txt',
        chunkIndex: 0,
        score: 0.92,
        text: 'NestJS is a progressive Node.js framework.',
      },
    ]);
  });

  it("returns I don't know when no chunks match", async () => {
    mockEmbeddings.embedText.mockResolvedValue([0.1, 0.2]);
    mockVector.search.mockResolvedValue([]);

    const result = await service.ask('Unknown topic?');

    expect(result.answer).toContain("I don't know");
    expect(result.sources).toEqual([]);
  });
});
