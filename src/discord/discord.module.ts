import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiscordService } from './discord.service';
import { DiscordGateway } from './discord.gateway';
import { ServicesModule } from '../services/services.module';

@Module({
  imports: [ConfigModule, ServicesModule],
  providers: [DiscordService, DiscordGateway],
  exports: [DiscordService],
})
export class DiscordModule {}