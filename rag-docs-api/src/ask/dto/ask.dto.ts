import { ApiProperty } from '@nestjs/swagger';

export class AskDto {
  @ApiProperty({
    example: 'What is NestJS?',
    description: 'Question to ask against uploaded documents',
  })
  question: string;
}
