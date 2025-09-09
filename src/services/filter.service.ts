import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

export interface FilterConfig {
  allowedBots: string[];
  allowedUsers: string[];
  blockedUsers: string[];
  listenChannels: string[];
}

export interface FilterRule {
  type: 'bot' | 'user' | 'channel';
  action: 'allow' | 'block';
  id: string;
  addedBy?: string;
  addedAt?: Date;
  reason?: string;
}

@Injectable()
export class FilterService {
  private readonly logger = new Logger(FilterService.name);
  private filters: FilterConfig;
  private filterRules: FilterRule[] = [];
  private readonly filtersPath = path.join(process.cwd(), 'filters.json');

  constructor(private configService: ConfigService) {
    this.loadFilters();
  }

  private loadFilters(): void {
    // First, load from environment variables (these are already arrays from discord.config.ts)
    const configFilters = this.configService.get('discord.filtering');
    
    this.filters = {
      allowedBots: configFilters?.allowedBots || [],
      allowedUsers: configFilters?.allowedUsers || [],
      blockedUsers: configFilters?.blockedUsers || [],
      listenChannels: configFilters?.listenChannels || [],
    };

    // Then, load from file if exists (overrides env vars)
    if (fs.existsSync(this.filtersPath)) {
      try {
        const fileContent = fs.readFileSync(this.filtersPath, 'utf-8');
        const savedFilters = JSON.parse(fileContent);
        this.filters = { ...this.filters, ...savedFilters.filters };
        this.filterRules = savedFilters.rules || [];
        this.logger.log('Filters loaded from file');
      } catch (error) {
        this.logger.error('Failed to load filters from file:', error);
      }
    } else {
      this.saveFilters();
    }
  }

  private saveFilters(): void {
    try {
      const data = {
        filters: this.filters,
        rules: this.filterRules,
        lastUpdated: new Date().toISOString(),
      };
      fs.writeFileSync(this.filtersPath, JSON.stringify(data, null, 2));
      this.logger.log('Filters saved to file');
    } catch (error) {
      this.logger.error('Failed to save filters:', error);
    }
  }

  // User management
  addAllowedUser(userId: string, addedBy?: string, reason?: string): boolean {
    if (this.filters.allowedUsers.includes(userId)) {
      return false;
    }
    
    this.filters.allowedUsers.push(userId);
    this.filterRules.push({
      type: 'user',
      action: 'allow',
      id: userId,
      addedBy,
      addedAt: new Date(),
      reason,
    });
    
    this.saveFilters();
    this.logger.log(`Added user ${userId} to allowed list`);
    return true;
  }

  removeAllowedUser(userId: string): boolean {
    const index = this.filters.allowedUsers.indexOf(userId);
    if (index === -1) {
      return false;
    }
    
    this.filters.allowedUsers.splice(index, 1);
    this.filterRules = this.filterRules.filter(rule => 
      !(rule.type === 'user' && rule.action === 'allow' && rule.id === userId)
    );
    
    this.saveFilters();
    this.logger.log(`Removed user ${userId} from allowed list`);
    return true;
  }

  blockUser(userId: string, addedBy?: string, reason?: string): boolean {
    if (this.filters.blockedUsers.includes(userId)) {
      return false;
    }
    
    // Remove from allowed if present
    this.removeAllowedUser(userId);
    
    this.filters.blockedUsers.push(userId);
    this.filterRules.push({
      type: 'user',
      action: 'block',
      id: userId,
      addedBy,
      addedAt: new Date(),
      reason,
    });
    
    this.saveFilters();
    this.logger.log(`Blocked user ${userId}`);
    return true;
  }

  unblockUser(userId: string): boolean {
    const index = this.filters.blockedUsers.indexOf(userId);
    if (index === -1) {
      return false;
    }
    
    this.filters.blockedUsers.splice(index, 1);
    this.filterRules = this.filterRules.filter(rule => 
      !(rule.type === 'user' && rule.action === 'block' && rule.id === userId)
    );
    
    this.saveFilters();
    this.logger.log(`Unblocked user ${userId}`);
    return true;
  }

  // Bot management
  addAllowedBot(botId: string, addedBy?: string, reason?: string): boolean {
    if (this.filters.allowedBots.includes(botId)) {
      return false;
    }
    
    this.filters.allowedBots.push(botId);
    this.filterRules.push({
      type: 'bot',
      action: 'allow',
      id: botId,
      addedBy,
      addedAt: new Date(),
      reason,
    });
    
    this.saveFilters();
    this.logger.log(`Added bot ${botId} to allowed list`);
    return true;
  }

  removeAllowedBot(botId: string): boolean {
    const index = this.filters.allowedBots.indexOf(botId);
    if (index === -1) {
      return false;
    }
    
    this.filters.allowedBots.splice(index, 1);
    this.filterRules = this.filterRules.filter(rule => 
      !(rule.type === 'bot' && rule.action === 'allow' && rule.id === botId)
    );
    
    this.saveFilters();
    this.logger.log(`Removed bot ${botId} from allowed list`);
    return true;
  }

  // Channel management
  addListenChannel(channelId: string, addedBy?: string, reason?: string): boolean {
    if (this.filters.listenChannels.includes(channelId)) {
      return false;
    }
    
    this.filters.listenChannels.push(channelId);
    this.filterRules.push({
      type: 'channel',
      action: 'allow',
      id: channelId,
      addedBy,
      addedAt: new Date(),
      reason,
    });
    
    this.saveFilters();
    this.logger.log(`Added channel ${channelId} to listen list`);
    return true;
  }

  removeListenChannel(channelId: string): boolean {
    const index = this.filters.listenChannels.indexOf(channelId);
    if (index === -1) {
      return false;
    }
    
    this.filters.listenChannels.splice(index, 1);
    this.filterRules = this.filterRules.filter(rule => 
      !(rule.type === 'channel' && rule.action === 'allow' && rule.id === channelId)
    );
    
    this.saveFilters();
    this.logger.log(`Removed channel ${channelId} from listen list`);
    return true;
  }

  // Get methods
  getAllowedUsers(): string[] {
    return [...this.filters.allowedUsers];
  }

  getBlockedUsers(): string[] {
    return [...this.filters.blockedUsers];
  }

  getAllowedBots(): string[] {
    return [...this.filters.allowedBots];
  }

  getListenChannels(): string[] {
    return [...this.filters.listenChannels];
  }

  getFilters(): FilterConfig {
    return { ...this.filters };
  }

  getFilterRules(): FilterRule[] {
    return [...this.filterRules];
  }

  // Check methods
  isUserAllowed(userId: string): boolean {
    // If blocked, always return false
    if (this.filters.blockedUsers.includes(userId)) {
      return false;
    }
    
    // If no allowed users configured, allow all (except blocked)
    if (this.filters.allowedUsers.length === 0) {
      return true;
    }
    
    // Check if user is in allowed list
    return this.filters.allowedUsers.includes(userId);
  }

  isBotAllowed(botId: string): boolean {
    // If no allowed bots configured, reject all bots
    if (this.filters.allowedBots.length === 0) {
      return false;
    }
    
    return this.filters.allowedBots.includes(botId);
  }

  isChannelAllowed(channelId: string): boolean {
    // If no channels configured, allow all
    if (this.filters.listenChannels.length === 0) {
      return true;
    }
    
    return this.filters.listenChannels.includes(channelId);
  }

  // Clear methods
  clearAllFilters(): void {
    this.filters = {
      allowedBots: [],
      allowedUsers: [],
      blockedUsers: [],
      listenChannels: [],
    };
    this.filterRules = [];
    this.saveFilters();
    this.logger.log('All filters cleared');
  }

  // Bulk operations
  importFilters(filters: Partial<FilterConfig>): void {
    this.filters = {
      ...this.filters,
      ...filters,
    };
    this.saveFilters();
    this.logger.log('Filters imported');
  }

  exportFilters(): string {
    return JSON.stringify({
      filters: this.filters,
      rules: this.filterRules,
      exportedAt: new Date().toISOString(),
    }, null, 2);
  }
}