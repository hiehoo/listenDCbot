import { IsString, IsBoolean, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AuthorDto {
  @IsString()
  id: string;

  @IsString()
  username: string;

  @IsString()
  @IsOptional()
  discriminator?: string;

  @IsBoolean()
  bot: boolean;
}

export class ChannelDto {
  @IsString()
  id: string;

  @IsString()
  type: string;
}

export class GuildDto {
  @IsString()
  id: string;

  @IsString()
  name: string;
}

export class AttachmentDto {
  @IsString()
  id: string;

  @IsString()
  filename: string;

  @IsString()
  url: string;

  @IsString()
  @IsOptional()
  contentType?: string;
}

export class EmbedDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  url?: string;

  @IsString()
  @IsOptional()
  color?: string;

  @IsArray()
  @IsOptional()
  fields?: any[];
}

export class MessageDto {
  @IsString()
  id: string;

  @IsString()
  content: string;

  @ValidateNested()
  @Type(() => AuthorDto)
  author: AuthorDto;

  @ValidateNested()
  @Type(() => ChannelDto)
  channel: ChannelDto;

  @ValidateNested()
  @Type(() => GuildDto)
  @IsOptional()
  guild?: GuildDto;

  @IsString()
  timestamp: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  @IsOptional()
  attachments?: AttachmentDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmbedDto)
  @IsOptional()
  embeds?: EmbedDto[];
}