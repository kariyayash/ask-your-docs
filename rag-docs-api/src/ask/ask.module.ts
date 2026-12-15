import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { VectorModule } from '../vector/vector.module';
import { AskController } from './ask.controller';
import { AskService } from './ask.service';

@Module({
  imports: [EmbeddingsModule, VectorModule],
  controllers: [AskController],
  providers: [AskService],
})
export class AskModule {}
