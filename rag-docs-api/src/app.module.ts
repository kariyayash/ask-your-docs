import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AskModule } from './ask/ask.module';
import { DocumentsModule } from './documents/documents.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', '127.0.0.1'),
        port: Number(config.get<string>('DB_PORT', '3307')),
        username: config.get<string>('DB_USER', 'rag_user'),
        password: config.get<string>('DB_PASS', 'rag_pass'),
        database: config.get<string>('DB_NAME', 'rag_docs'),
        autoLoadEntities: true,
        synchronize: true,
        extra: {
          allowPublicKeyRetrieval: true,
        },
      }),
    }),
    DocumentsModule,
    AskModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
