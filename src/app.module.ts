import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiscordModule } from './discord/discord.module';
import { HandlersModule } from './handlers/handlers.module';
import { TelegramModule } from './telegram/telegram.module';
import { ServicesModule } from './services/services.module';
import discordConfig from './config/discord.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [discordConfig],
      envFilePath: ['.env', '.env.local'],
    }),
    ServicesModule,
    TelegramModule,
    DiscordModule,
    HandlersModule,
  ],
})
export class AppModule {}