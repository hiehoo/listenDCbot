import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FilterService } from './filter.service';

@Module({
  imports: [ConfigModule],
  providers: [FilterService],
  exports: [FilterService],
})
export class ServicesModule {}