import { Injectable, Logger } from '@nestjs/common';
import { 
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { DiscordService } from './discord.service';
import { Message } from 'discord.js';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
@Injectable()
export class DiscordGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(DiscordGateway.name);

  constructor(private readonly discordService: DiscordService) {}

  afterInit(server: Server) {
    this.logger.log('Discord Gateway initialized');
    
    // Subscribe to Discord messages and emit them to connected WebSocket clients
    this.discordService.getMessageObservable().subscribe({
      next: (message: Message) => {
        this.handleDiscordMessage(message);
      },
      error: (error) => {
        this.logger.error('Error in message subscription:', error);
      },
    });
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.emit('connection', { status: 'Connected to Discord Bot Gateway' });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  private handleDiscordMessage(message: Message) {
    const messageData = {
      id: message.id,
      content: message.content,
      author: {
        id: message.author.id,
        username: message.author.username,
        discriminator: message.author.discriminator,
        bot: message.author.bot,
      },
      channel: {
        id: message.channel.id,
        type: message.channel.type,
      },
      guild: message.guild ? {
        id: message.guild.id,
        name: message.guild.name,
      } : null,
      timestamp: message.createdTimestamp,
      attachments: Array.from(message.attachments.values()).map(att => ({
        id: att.id,
        filename: att.name,
        size: att.size,
        url: att.url,
      })),
      embeds: message.embeds.map(embed => ({
        title: embed.title,
        description: embed.description,
        url: embed.url,
        color: embed.color,
        fields: embed.fields,
      })),
    };

    // Emit to all connected WebSocket clients
    this.server.emit('discord:message', messageData);
    
    // Log for debugging
    this.logger.debug(`Emitted Discord message to WebSocket clients: ${message.id}`);
  }

  // Method to emit custom events
  emitCustomEvent(event: string, data: any) {
    this.server.emit(event, data);
  }
}