import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiscordModule } from '../discord/discord.module';
import { TelegramModule } from '../telegram/telegram.module';
import { ServicesModule } from '../services/services.module';
import { MessageHandler } from './message.handler';
import { CommandHandler } from './command.handler';

@Module({
  imports: [ConfigModule, DiscordModule, TelegramModule, ServicesModule],
  providers: [MessageHandler, CommandHandler],
  exports: [MessageHandler, CommandHandler],
})
export class HandlersModule {}