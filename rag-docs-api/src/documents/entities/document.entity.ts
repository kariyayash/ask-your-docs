import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Chunk } from './chunk.entity';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  filename: string;

  @Column({ length: 100 })
  mimeType: string;

  @Column('int')
  size: number;

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  contentHash: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Chunk, (chunk) => chunk.document, { cascade: true })
  chunks: Chunk[];
}
