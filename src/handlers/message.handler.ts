import { Injectable, Logger } from '@nestjs/common';
import { Message } from 'discord.js';
import { DiscordService } from '../discord/discord.service';
import { ConfigService } from '@nestjs/config';
import { TelegramService } from '../telegram/telegram.service';

@Injectable()
export class MessageHandler {
  private readonly logger = new Logger(MessageHandler.name);
  private readonly commandPrefix: string;

  constructor(
    private readonly discordService: DiscordService,
    private readonly configService: ConfigService,
    private readonly telegramService: TelegramService,
  ) {
    this.commandPrefix = this.configService.get<string>('discord.commandPrefix', '!');
    this.initializeMessageListener();
  }

  private initializeMessageListener(): void {
    this.discordService.getMessageObservable().subscribe({
      next: (message: Message) => {
        this.handleMessage(message);
      },
      error: (error) => {
        this.logger.error('Error handling message:', error);
      },
    });
  }

  private async handleMessage(message: Message): Promise<void> {
    try {
      // Check if it's a command
      if (message.content.startsWith(this.commandPrefix)) {
        await this.handleCommand(message);
      } else {
        await this.handleRegularMessage(message);
      }
    } catch (error) {
      this.logger.error(`Error processing message ${message.id}:`, error);
    }
  }

  private async handleCommand(message: Message): Promise<void> {
    const args = message.content.slice(this.commandPrefix.length).trim().split(/ +/);
    const command = args.shift()?.toLowerCase();

    if (!command) return;

    this.logger.log(`Command received: ${command} from ${message.author.tag}`);

    // Handle different commands
    switch (command) {
      case 'ping':
        await this.handlePingCommand(message);
        break;
      case 'info':
        await this.handleInfoCommand(message);
        break;
      case 'stats':
        await this.handleStatsCommand(message);
        break;
      case 'help':
        await this.handleHelpCommand(message);
        break;
      default:
        await message.reply(`Unknown command: ${command}. Use ${this.commandPrefix}help for available commands.`);
    }
  }

  private async handleRegularMessage(message: Message): Promise<void> {
    // Log the message for monitoring
    this.logger.log(`Message from ${message.author.tag} (${message.author.id}): ${message.content}`);

    // Check for specific patterns or keywords
    if (message.author.bot) {
      await this.handleBotMessage(message);
    } else {
      await this.handleUserMessage(message);
    }
  }

  private async handleBotMessage(message: Message): Promise<void> {
    this.logger.debug(`Bot message detected from ${message.author.tag}`);
    
    // Send to Telegram
    await this.telegramService.sendDiscordMessage(message);
    
    // You can add specific handling for different bots here
    // For example, if it's a specific monitoring bot, you might want to parse its output
    
    // Example: Check for embed messages from bots
    if (message.embeds.length > 0) {
      this.logger.log(`Bot ${message.author.tag} sent ${message.embeds.length} embed(s)`);
      // Process embeds as needed
    }

    // Example: Check for specific bot patterns
    if (message.content.includes('alert') || message.content.includes('warning')) {
      this.logger.warn(`Alert from bot ${message.author.tag}: ${message.content}`);
      // Send alert to Telegram
      await this.telegramService.sendBotAlert(
        `Alert from ${message.author.tag}`,
        message.content,
        'warning'
      );
    }
  }

  private async handleUserMessage(message: Message): Promise<void> {
    // Handle regular user messages
    // Send to Telegram if it's from an allowed user
    await this.telegramService.sendDiscordMessage(message);
    
    // You can add keyword detection, sentiment analysis, etc.
    
    // Example: Respond to mentions
    if (message.mentions.has(this.discordService.getClient().user)) {
      await message.reply('Hello! How can I help you?');
    }
  }

  private async handlePingCommand(message: Message): Promise<void> {
    const latency = Date.now() - message.createdTimestamp;
    await message.reply(`Pong! Latency: ${latency}ms`);
  }

  private async handleInfoCommand(message: Message): Promise<void> {
    const client = this.discordService.getClient();
    const info = {
      botName: client.user?.tag,
      serverId: message.guild?.id,
      serverName: message.guild?.name,
      channelId: message.channel.id,
      userId: message.author.id,
      username: message.author.tag,
    };
    
    await message.reply(`\`\`\`json\n${JSON.stringify(info, null, 2)}\n\`\`\``);
  }

  private async handleStatsCommand(message: Message): Promise<void> {
    const client = this.discordService.getClient();
    const stats = {
      guilds: client.guilds.cache.size,
      channels: client.channels.cache.size,
      users: client.users.cache.size,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024,
    };
    
    await message.reply(
      `📊 **Bot Statistics**\n` +
      `Guilds: ${stats.guilds}\n` +
      `Channels: ${stats.channels}\n` +
      `Users: ${stats.users}\n` +
      `Uptime: ${Math.floor(stats.uptime / 60)} minutes\n` +
      `Memory: ${stats.memoryUsage.toFixed(2)} MB`
    );
  }

  private async handleHelpCommand(message: Message): Promise<void> {
    const helpMessage = 
      `**Available Commands:**\n\n` +
      `**Basic Commands:**\n` +
      `\`${this.commandPrefix}ping\` - Check bot latency\n` +
      `\`${this.commandPrefix}info\` - Get information about current context\n` +
      `\`${this.commandPrefix}stats\` - Display bot statistics\n` +
      `\`${this.commandPrefix}help\` - Show this help message\n\n` +
      `**Filter Management:**\n` +
      `\`${this.commandPrefix}filter user <add|remove|block|unblock|list> [id]\` - Manage user filters\n` +
      `\`${this.commandPrefix}filter bot <add|remove|list> [id]\` - Manage bot filters\n` +
      `\`${this.commandPrefix}filter channel <add|remove|list> [id]\` - Manage channel filters\n\n` +
      `**Monitoring:**\n` +
      `\`${this.commandPrefix}monitor <@user|user_id>\` - Monitor specific user or bot\n` +
      `\`${this.commandPrefix}listen <channel_id|#channel>\` - Listen to specific channel`;
    
    await message.reply(helpMessage);
  }
}