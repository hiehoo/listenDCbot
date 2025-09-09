import { Injectable, Logger } from '@nestjs/common';
import { Message } from 'discord.js';
import { FilterService } from '../services/filter.service';
import { TelegramService } from '../telegram/telegram.service';

export interface Command {
  name: string;
  description: string;
  aliases?: string[];
  usage?: string;
  cooldown?: number;
  permissions?: string[];
  execute: (message: Message, args: string[]) => Promise<void>;
}

@Injectable()
export class CommandHandler {
  private readonly logger = new Logger(CommandHandler.name);
  private commands = new Map<string, Command>();
  private cooldowns = new Map<string, Map<string, number>>();

  constructor(
    private readonly filterService: FilterService,
    private readonly telegramService: TelegramService,
  ) {
    this.registerDefaultCommands();
  }

  private registerDefaultCommands(): void {
    // Register built-in commands
    this.registerCommand({
      name: 'monitor',
      description: 'Start monitoring specific users or bots',
      usage: 'monitor <@user|user_id>',
      execute: async (message, args) => {
        if (args.length === 0) {
          await message.reply('Please specify a user or bot to monitor.');
          return;
        }
        
        const target = args[0];
        await message.reply(`Now monitoring: ${target}`);
        this.logger.log(`Started monitoring ${target} requested by ${message.author.tag}`);
      },
    });

    this.registerCommand({
      name: 'filter',
      description: 'Configure message filtering',
      usage: 'filter <user|bot|channel> <add|remove|block|unblock|list> [id]',
      execute: async (message, args) => {
        const filterType = args[0];
        const action = args[1];
        const id = args[2];

        if (!filterType || !action) {
          await message.reply('Usage: `!filter <user|bot|channel> <add|remove|block|unblock|list> [id]`');
          return;
        }

        switch (filterType) {
          case 'user':
            await this.handleUserFilter(message, action, id);
            break;
          case 'bot':
            await this.handleBotFilter(message, action, id);
            break;
          case 'channel':
            await this.handleChannelFilter(message, action, id);
            break;
          default:
            await message.reply('Invalid filter type. Use: user, bot, or channel');
        }
      },
    });

    this.registerCommand({
      name: 'listen',
      description: 'Configure channel listening',
      usage: 'listen <channel_id|#channel>',
      execute: async (message, args) => {
        if (args.length === 0) {
          await message.reply('Please specify a channel to listen to.');
          return;
        }
        
        const channel = args[0];
        await message.reply(`Now listening to channel: ${channel}`);
        this.logger.log(`Started listening to ${channel} requested by ${message.author.tag}`);
      },
    });
  }

  registerCommand(command: Command): void {
    this.commands.set(command.name, command);
    
    // Register aliases
    if (command.aliases) {
      command.aliases.forEach(alias => {
        this.commands.set(alias, command);
      });
    }
    
    this.logger.log(`Registered command: ${command.name}`);
  }

  async executeCommand(commandName: string, message: Message, args: string[]): Promise<void> {
    const command = this.commands.get(commandName);
    
    if (!command) {
      this.logger.warn(`Command not found: ${commandName}`);
      return;
    }

    // Check cooldown
    if (command.cooldown && !this.checkCooldown(message.author.id, command.name, command.cooldown)) {
      await message.reply('Please wait before using this command again.');
      return;
    }

    // Check permissions
    if (command.permissions && !this.checkPermissions(message, command.permissions)) {
      await message.reply('You do not have permission to use this command.');
      return;
    }

    try {
      await command.execute(message, args);
    } catch (error) {
      this.logger.error(`Error executing command ${commandName}:`, error);
      await message.reply('There was an error executing that command.');
    }
  }

  private checkCooldown(userId: string, commandName: string, cooldownTime: number): boolean {
    if (!this.cooldowns.has(commandName)) {
      this.cooldowns.set(commandName, new Map());
    }

    const now = Date.now();
    const timestamps = this.cooldowns.get(commandName)!;
    const cooldownAmount = cooldownTime * 1000;

    if (timestamps.has(userId)) {
      const expirationTime = timestamps.get(userId)! + cooldownAmount;

      if (now < expirationTime) {
        return false;
      }
    }

    timestamps.set(userId, now);
    setTimeout(() => timestamps.delete(userId), cooldownAmount);

    return true;
  }

  private checkPermissions(message: Message, permissions: string[]): boolean {
    if (!message.guild) return true; // DMs don't have permissions
    
    const member = message.guild.members.cache.get(message.author.id);
    if (!member) return false;

    // Check if user has required permissions
    return permissions.every(permission => 
      member.permissions.has(permission as any)
    );
  }

  getCommand(name: string): Command | undefined {
    return this.commands.get(name);
  }

  getAllCommands(): Command[] {
    // Return unique commands (not aliases)
    const uniqueCommands = new Set<Command>();
    this.commands.forEach(command => uniqueCommands.add(command));
    return Array.from(uniqueCommands);
  }

  private async handleUserFilter(message: Message, action: string, id?: string): Promise<void> {
    switch (action) {
      case 'add':
        if (!id) {
          await message.reply('Please provide a user ID to add.');
          return;
        }
        if (this.filterService.addAllowedUser(id, message.author.tag)) {
          await message.reply(`✅ Added user ${id} to allowed list.`);
          await this.telegramService.sendFilterUpdate('Add Allowed User', 'user', id, message.author.tag);
        } else {
          await message.reply(`User ${id} is already in the allowed list.`);
        }
        break;
      
      case 'remove':
        if (!id) {
          await message.reply('Please provide a user ID to remove.');
          return;
        }
        if (this.filterService.removeAllowedUser(id)) {
          await message.reply(`✅ Removed user ${id} from allowed list.`);
          await this.telegramService.sendFilterUpdate('Remove Allowed User', 'user', id, message.author.tag);
        } else {
          await message.reply(`User ${id} is not in the allowed list.`);
        }
        break;
      
      case 'block':
        if (!id) {
          await message.reply('Please provide a user ID to block.');
          return;
        }
        if (this.filterService.blockUser(id, message.author.tag)) {
          await message.reply(`🚫 Blocked user ${id}.`);
          await this.telegramService.sendFilterUpdate('Block User', 'user', id, message.author.tag);
        } else {
          await message.reply(`User ${id} is already blocked.`);
        }
        break;
      
      case 'unblock':
        if (!id) {
          await message.reply('Please provide a user ID to unblock.');
          return;
        }
        if (this.filterService.unblockUser(id)) {
          await message.reply(`✅ Unblocked user ${id}.`);
          await this.telegramService.sendFilterUpdate('Unblock User', 'user', id, message.author.tag);
        } else {
          await message.reply(`User ${id} is not blocked.`);
        }
        break;
      
      case 'list':
        const allowedUsers = this.filterService.getAllowedUsers();
        const blockedUsers = this.filterService.getBlockedUsers();
        let response = '**User Filters:**\n';
        response += `Allowed Users: ${allowedUsers.length > 0 ? allowedUsers.join(', ') : 'None'}\n`;
        response += `Blocked Users: ${blockedUsers.length > 0 ? blockedUsers.join(', ') : 'None'}`;
        await message.reply(response);
        break;
      
      default:
        await message.reply('Invalid action. Use: add, remove, block, unblock, or list');
    }
  }

  private async handleBotFilter(message: Message, action: string, id?: string): Promise<void> {
    switch (action) {
      case 'add':
        if (!id) {
          await message.reply('Please provide a bot ID to add.');
          return;
        }
        if (this.filterService.addAllowedBot(id, message.author.tag)) {
          await message.reply(`✅ Added bot ${id} to allowed list.`);
          await this.telegramService.sendFilterUpdate('Add Allowed Bot', 'bot', id, message.author.tag);
        } else {
          await message.reply(`Bot ${id} is already in the allowed list.`);
        }
        break;
      
      case 'remove':
        if (!id) {
          await message.reply('Please provide a bot ID to remove.');
          return;
        }
        if (this.filterService.removeAllowedBot(id)) {
          await message.reply(`✅ Removed bot ${id} from allowed list.`);
          await this.telegramService.sendFilterUpdate('Remove Allowed Bot', 'bot', id, message.author.tag);
        } else {
          await message.reply(`Bot ${id} is not in the allowed list.`);
        }
        break;
      
      case 'list':
        const allowedBots = this.filterService.getAllowedBots();
        await message.reply(`**Allowed Bots:** ${allowedBots.length > 0 ? allowedBots.join(', ') : 'None'}`);
        break;
      
      default:
        await message.reply('Invalid action for bots. Use: add, remove, or list');
    }
  }

  private async handleChannelFilter(message: Message, action: string, id?: string): Promise<void> {
    switch (action) {
      case 'add':
        if (!id) {
          await message.reply('Please provide a channel ID to add.');
          return;
        }
        if (this.filterService.addListenChannel(id, message.author.tag)) {
          await message.reply(`✅ Added channel ${id} to listen list.`);
          await this.telegramService.sendFilterUpdate('Add Listen Channel', 'channel', id, message.author.tag);
        } else {
          await message.reply(`Channel ${id} is already in the listen list.`);
        }
        break;
      
      case 'remove':
        if (!id) {
          await message.reply('Please provide a channel ID to remove.');
          return;
        }
        if (this.filterService.removeListenChannel(id)) {
          await message.reply(`✅ Removed channel ${id} from listen list.`);
          await this.telegramService.sendFilterUpdate('Remove Listen Channel', 'channel', id, message.author.tag);
        } else {
          await message.reply(`Channel ${id} is not in the listen list.`);
        }
        break;
      
      case 'list':
        const listenChannels = this.filterService.getListenChannels();
        await message.reply(`**Listen Channels:** ${listenChannels.length > 0 ? listenChannels.join(', ') : 'None'}`);
        break;
      
      default:
        await message.reply('Invalid action for channels. Use: add, remove, or list');
    }
  }
}