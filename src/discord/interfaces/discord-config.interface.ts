import { GatewayIntentBits } from 'discord.js';

export interface DiscordConfig {
  token: string;
  clientId: string;
  commandPrefix: string;
  filtering: FilteringConfig;
  intents: (keyof typeof GatewayIntentBits)[];
  rateLimiting: RateLimitConfig;
}

export interface FilteringConfig {
  allowedBots: string[];
  allowedUsers: string[];
  blockedUsers: string[];
  listenChannels: string[];
}

export interface RateLimitConfig {
  enabled: boolean;
  maxMessagesPerMinute: number;
  maxCommandsPerMinute: number;
}

export interface MessageFilter {
  userId?: string;
  username?: string;
  isBot?: boolean;
  channelId?: string;
  guildId?: string;
}