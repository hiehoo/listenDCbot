import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as TelegramBot from 'node-telegram-bot-api';
import { Message } from 'discord.js';

export interface TelegramConfig {
  token: string;
  channelId: string;
  enableNotifications: boolean;
}

export interface MessageTemplate {
  type: 'discord_message' | 'bot_alert' | 'system_notification';
  title: string;
  content: string;
  author?: {
    name: string;
    id: string;
    isBot: boolean;
  };
  channel?: {
    name: string;
    id: string;
  };
  server?: {
    name: string;
    id: string;
  };
  timestamp: Date;
  attachments?: string[];
  embeds?: any[];
}

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private bot: TelegramBot;
  private config: TelegramConfig;
  private isEnabled: boolean = false;

  constructor(private configService: ConfigService) {
    this.config = {
      token: this.configService.get<string>('TELEGRAM_BOT_TOKEN', ''),
      channelId: this.configService.get<string>('TELEGRAM_CHANNEL_ID', ''),
      enableNotifications: this.configService.get<boolean>('TELEGRAM_ENABLE_NOTIFICATIONS', false),
    };
  }

  async onModuleInit(): Promise<void> {
    if (!this.config.token || !this.config.channelId || !this.config.enableNotifications) {
      this.logger.warn('Telegram notifications disabled - missing configuration');
      return;
    }

    try {
      this.bot = new TelegramBot(this.config.token, { polling: false });
      this.isEnabled = true;
      this.logger.log('Telegram bot initialized successfully');
      
      // Test connection
      const me = await this.bot.getMe();
      this.logger.log(`Telegram bot connected as @${me.username}`);
    } catch (error) {
      this.logger.error('Failed to initialize Telegram bot:', error);
      this.isEnabled = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.bot) {
      await this.bot.stopPolling();
      this.logger.log('Telegram bot stopped');
    }
  }

  async sendDiscordMessage(message: Message): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    const template = this.createDiscordMessageTemplate(message);
    const formattedMessage = this.formatMessage(template);

    try {
      await this.sendMessage(formattedMessage, {
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      });
      this.logger.debug(`Sent Discord message to Telegram: ${message.id}`);
    } catch (error) {
      this.logger.error('Failed to send message to Telegram:', error);
    }
  }

  private createDiscordMessageTemplate(message: Message): MessageTemplate {
    return {
      type: 'discord_message',
      title: message.author.bot ? '🤖 Bot Message' : '👤 User Message',
      content: message.content,
      author: {
        name: message.author.username,
        id: message.author.id,
        isBot: message.author.bot,
      },
      channel: {
        name: message.channel.id,
        id: message.channel.id,
      },
      server: message.guild ? {
        name: message.guild.name,
        id: message.guild.id,
      } : undefined,
      timestamp: message.createdAt,
      attachments: message.attachments.map(att => att.url),
      embeds: message.embeds.map(embed => ({
        title: embed.title,
        description: embed.description,
        url: embed.url,
        fields: embed.fields,
      })),
    };
  }

  private formatMessage(template: MessageTemplate): string {
    const { title, content, author, channel, server, timestamp, attachments, embeds } = template;
    
    let message = `<b>${this.escapeHtml(title)}</b>\n`;
    message += `━━━━━━━━━━━━━━━━━━━━\n\n`;
    
    // Author information
    if (author) {
      const authorIcon = author.isBot ? '🤖' : '👤';
      message += `${authorIcon} <b>Author:</b> ${this.escapeHtml(author.name)}\n`;
      message += `🆔 <b>ID:</b> <code>${author.id}</code>\n`;
    }
    
    // Server and channel information
    if (server) {
      message += `🏢 <b>Server:</b> ${this.escapeHtml(server.name)}\n`;
    }
    message += `📢 <b>Channel:</b> #${channel?.id || 'unknown'}\n`;
    
    // Timestamp
    message += `🕐 <b>Time:</b> ${timestamp.toLocaleString()}\n\n`;
    
    // Message content
    if (content) {
      message += `📝 <b>Message:</b>\n`;
      message += `<pre>${this.escapeHtml(this.truncateMessage(content, 3000))}</pre>\n\n`;
    }
    
    // Embeds
    if (embeds && embeds.length > 0) {
      message += `📋 <b>Embeds (${embeds.length}):</b>\n`;
      embeds.forEach((embed, index) => {
        if (embed.title) {
          message += `  ${index + 1}. ${this.escapeHtml(embed.title)}\n`;
        }
        if (embed.description) {
          message += `     ${this.escapeHtml(this.truncateMessage(embed.description, 200))}\n`;
        }
      });
      message += '\n';
    }
    
    // Attachments
    if (attachments && attachments.length > 0) {
      message += `📎 <b>Attachments (${attachments.length}):</b>\n`;
      attachments.forEach((url, index) => {
        message += `  ${index + 1}. <a href="${url}">Attachment ${index + 1}</a>\n`;
      });
    }
    
    message += `\n━━━━━━━━━━━━━━━━━━━━`;
    message += `\n#discord #bot_monitor`;
    
    return message;
  }

  async sendBotAlert(title: string, content: string, severity: 'info' | 'warning' | 'error' = 'info'): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    const icons = {
      info: 'ℹ️',
      warning: '⚠️',
      error: '🚨',
    };

    const message = `${icons[severity]} <b>${this.escapeHtml(title)}</b>\n\n${this.escapeHtml(content)}\n\n#alert #${severity}`;

    try {
      await this.sendMessage(message, { parse_mode: 'HTML' });
      this.logger.debug(`Sent ${severity} alert to Telegram`);
    } catch (error) {
      this.logger.error('Failed to send alert to Telegram:', error);
    }
  }

  async sendFilterUpdate(action: string, filterType: string, id: string, addedBy?: string): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    const message = `🔧 <b>Filter Update</b>\n\n` +
      `<b>Action:</b> ${this.escapeHtml(action)}\n` +
      `<b>Type:</b> ${this.escapeHtml(filterType)}\n` +
      `<b>ID:</b> <code>${id}</code>\n` +
      `${addedBy ? `<b>By:</b> ${this.escapeHtml(addedBy)}\n` : ''}` +
      `<b>Time:</b> ${new Date().toLocaleString()}\n\n` +
      `#filter_update #${filterType}`;

    try {
      await this.sendMessage(message, { parse_mode: 'HTML' });
    } catch (error) {
      this.logger.error('Failed to send filter update to Telegram:', error);
    }
  }

  async sendStatistics(stats: any): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    const message = `📊 <b>Bot Statistics</b>\n\n` +
      `<b>Guilds:</b> ${stats.guilds}\n` +
      `<b>Channels:</b> ${stats.channels}\n` +
      `<b>Users:</b> ${stats.users}\n` +
      `<b>Messages Processed:</b> ${stats.messagesProcessed || 0}\n` +
      `<b>Uptime:</b> ${Math.floor(stats.uptime / 60)} minutes\n` +
      `<b>Memory:</b> ${stats.memoryUsage?.toFixed(2) || 0} MB\n\n` +
      `#statistics #monitoring`;

    try {
      await this.sendMessage(message, { parse_mode: 'HTML' });
    } catch (error) {
      this.logger.error('Failed to send statistics to Telegram:', error);
    }
  }

  private async sendMessage(text: string, options?: TelegramBot.SendMessageOptions): Promise<void> {
    if (!this.bot || !this.isEnabled) {
      return;
    }

    try {
      await this.bot.sendMessage(this.config.channelId, text, options);
    } catch (error) {
      this.logger.error('Failed to send Telegram message:', error);
      throw error;
    }
  }

  private escapeHtml(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private truncateMessage(text: string, maxLength: number): string {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  isConfigured(): boolean {
    return this.isEnabled;
  }

  getConfig(): Partial<TelegramConfig> {
    return {
      channelId: this.config.channelId,
      enableNotifications: this.config.enableNotifications,
    };
  }
}