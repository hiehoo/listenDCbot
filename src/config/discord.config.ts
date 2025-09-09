import { registerAs } from '@nestjs/config';

export default registerAs('discord', () => ({
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.DISCORD_CLIENT_ID,
  commandPrefix: process.env.COMMAND_PREFIX || '!',
  
  filtering: {
    allowedBots: process.env.ALLOWED_BOTS?.split(',').filter(Boolean) || [],
    allowedUsers: process.env.ALLOWED_USERS?.split(',').filter(Boolean) || [],
    blockedUsers: process.env.BLOCKED_USERS?.split(',').filter(Boolean) || [],
    listenChannels: process.env.LISTEN_CHANNELS?.split(',').filter(Boolean) || [],
  },
  
  intents: [
    'Guilds',
    'GuildMessages',
    'MessageContent',
    'GuildMembers',
    'DirectMessages',
  ],
  
  rateLimiting: {
    enabled: true,
    maxMessagesPerMinute: 60,
    maxCommandsPerMinute: 20,
  },
}));