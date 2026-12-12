import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StudentsModule } from './students/students.module.js';

@Module({
  imports: [PrismaModule, StudentsModule, AiModule],
})
export class AppModule {}
