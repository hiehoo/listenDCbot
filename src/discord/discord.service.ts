import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client, GatewayIntentBits, Message, Events } from 'discord.js';
import { Subject } from 'rxjs';
import { DiscordConfig, MessageFilter } from './interfaces/discord-config.interface';
import { FilterService } from '../services/filter.service';

@Injectable()
export class DiscordService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DiscordService.name);
  private client: Client;
  private config: DiscordConfig;
  private messageSubject = new Subject<Message>();
  private rateLimitMap = new Map<string, number[]>();

  constructor(
    private configService: ConfigService,
    private filterService: FilterService,
  ) {
    this.config = this.configService.get<DiscordConfig>('discord');
    this.initializeClient();
  }

  private initializeClient(): void {
    const intents = this.config.intents.map(intent => GatewayIntentBits[intent]);
    
    this.client = new Client({
      intents: intents as any,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.client.once(Events.ClientReady, (client) => {
      this.logger.log(`Discord bot logged in as ${client.user.tag}`);
    });

    this.client.on(Events.MessageCreate, (message: Message) => {
      this.handleMessage(message);
    });

    this.client.on(Events.Error, (error) => {
      this.logger.error('Discord client error:', error);
    });

    this.client.on(Events.Warn, (warning) => {
      this.logger.warn('Discord client warning:', warning);
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.login(this.config.token);
      this.logger.log('Discord bot successfully connected');
    } catch (error) {
      this.logger.error('Failed to connect to Discord:', error);
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.destroy();
      this.logger.log('Discord bot disconnected');
    }
    this.messageSubject.complete();
  }

  private handleMessage(message: Message): void {
    // Skip messages from self
    if (message.author.id === this.client.user?.id) {
      return;
    }

    // Apply rate limiting if enabled
    if (this.config.rateLimiting.enabled && !this.checkRateLimit(message.author.id)) {
      this.logger.warn(`Rate limit exceeded for user ${message.author.tag}`);
      return;
    }

    // Apply message filtering
    if (!this.shouldProcessMessage(message)) {
      return;
    }

    this.logger.debug(`Processing message from ${message.author.tag}: ${message.content}`);
    this.messageSubject.next(message);
  }

  private shouldProcessMessage(message: Message): boolean {
    const filter: MessageFilter = {
      userId: message.author.id,
      username: message.author.username,
      isBot: message.author.bot,
      channelId: message.channel.id,
      guildId: message.guild?.id,
    };

    // Use FilterService for checking
    // Check if message is from a blocked user
    const blockedUsers = this.filterService.getBlockedUsers();
    if (blockedUsers.includes(filter.userId)) {
      this.logger.debug(`Blocked message from user ${filter.username}`);
      return false;
    }

    // Check channel filtering
    if (!this.filterService.isChannelAllowed(filter.channelId)) {
      this.logger.debug(`Filtered out message from channel ${filter.channelId}`);
      return false;
    }

    // Check bot filtering
    if (filter.isBot) {
      if (!this.filterService.isBotAllowed(filter.userId)) {
        this.logger.debug(`Filtered out bot message from ${filter.username}`);
        return false;
      }
    } else {
      // Check user filtering (for non-bots)
      if (!this.filterService.isUserAllowed(filter.userId)) {
        this.logger.debug(`Filtered out user message from ${filter.username}`);
        return false;
      }
    }

    return true;
  }

  private checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const userTimestamps = this.rateLimitMap.get(userId) || [];
    
    // Remove timestamps older than 1 minute
    const recentTimestamps = userTimestamps.filter(ts => now - ts < 60000);
    
    if (recentTimestamps.length >= this.config.rateLimiting.maxMessagesPerMinute) {
      return false;
    }
    
    recentTimestamps.push(now);
    this.rateLimitMap.set(userId, recentTimestamps);
    
    return true;
  }

  getMessageObservable() {
    return this.messageSubject.asObservable();
  }

  getClient(): Client {
    return this.client;
  }

  async sendMessage(channelId: string, content: string): Promise<Message> {
    const channel = await this.client.channels.fetch(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }
    
    if (!channel.isTextBased()) {
      throw new Error(`Channel ${channelId} is not a text-based channel`);
    }
    
    // Type guard ensures channel has send method
    if ('send' in channel) {
      return channel.send(content);
    }
    
    throw new Error(`Channel ${channelId} does not support sending messages`);
  }

  async replyToMessage(message: Message, content: string): Promise<Message> {
    return message.reply(content);
  }
}