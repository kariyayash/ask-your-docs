import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AskResponse, AskService, RetrievedChunk } from './ask.service';
import { AskDto } from './dto/ask.dto';

@ApiTags('ask')
@Controller('ask')
export class AskController {
  constructor(private readonly askService: AskService) {}

  @Post()
  @ApiOperation({ summary: 'Ask a question and get a source-cited answer' })
  async ask(@Body() body: AskDto): Promise<AskResponse> {
    return this.askService.ask(body.question);
  }

  @Post('retrieve')
  @ApiOperation({ summary: 'Retrieve top matching chunks without LLM' })
  async retrieve(@Body() body: AskDto): Promise<RetrievedChunk[]> {
    return this.askService.retrieve(body.question);
  }
}
