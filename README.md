# Discord Bot with NestJS

A powerful Discord bot built with NestJS framework that listens to messages from specific bots and users in Discord channels.

## 🚀 Features

- **Message Listening**: Monitors Discord channels for messages from specific users and bots
- **Bot/User Filtering**: Configurable whitelist/blacklist for bots and users
- **Channel Filtering**: Listen to specific channels only
- **Command System**: Built-in command handler with customizable commands
- **WebSocket Gateway**: Real-time message streaming via Socket.io
- **Rate Limiting**: Prevent spam with configurable rate limits
- **Modular Architecture**: Clean, maintainable code structure using NestJS modules

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Discord Bot Token (from Discord Developer Portal)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/listendcbot.git
cd listendcbot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Discord bot credentials:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Discord Bot Configuration
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here

# Bot Filtering (comma-separated IDs)
ALLOWED_BOTS=bot_id1,bot_id2
ALLOWED_USERS=user_id1,user_id2
BLOCKED_USERS=

# Channel Configuration (comma-separated channel IDs)
LISTEN_CHANNELS=channel_id1,channel_id2

# Command Configuration
COMMAND_PREFIX=!

# Application Configuration
NODE_ENV=development
PORT=3000
```

## 🤖 Setting Up Discord Bot

### Step 1: Create Discord Application
1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **"New Application"** and name it
3. Navigate to **"Bot"** section
4. Click **"Add Bot"**

### Step 2: Get Bot Token
1. In Bot section, click **"Reset Token"** or **"Copy"**
2. Save this token to your `.env` file as `DISCORD_TOKEN`
3. Copy Application ID from General Information as `DISCORD_CLIENT_ID`

### Step 3: Configure Bot Permissions
Enable these Privileged Gateway Intents:
- ✅ **MESSAGE CONTENT INTENT** (required)
- ✅ **SERVER MEMBERS INTENT**
- ✅ **PRESENCE INTENT** (optional)

### Step 4: Generate Invite Link
1. Go to **OAuth2** → **URL Generator**
2. Select Scopes:
   - ✅ `bot`
   - ✅ `applications.commands`
3. Select Bot Permissions:
   - ✅ Send Messages
   - ✅ Read Message History
   - ✅ View Channels
   - ✅ Embed Links
   - ✅ Use External Emojis
   - ✅ Add Reactions
4. Use generated URL to invite bot to your server

## 🎮 Available Commands

| Command | Description | Usage |
|---------|-------------|-------|
| `!ping` | Check bot latency | `!ping` |
| `!info` | Get current context info | `!info` |
| `!stats` | Display bot statistics | `!stats` |
| `!help` | Show available commands | `!help` |
| `!monitor` | Monitor specific users/bots | `!monitor @user` or `!monitor user_id` |
| `!filter` | Configure message filtering | `!filter add/remove/list [user_id]` |
| `!listen` | Configure channel listening | `!listen #channel` or `!listen channel_id` |

## 🔍 Getting Discord IDs

1. Enable Developer Mode: Settings → Advanced → Developer Mode ✅
2. Right-click on:
   - **User/Bot** → "Copy User ID"
   - **Channel** → "Copy Channel ID"
   - **Server** → "Copy Server ID"

## 📡 Message Filtering

The bot filters messages based on:

| Filter Type | Environment Variable | Description |
|-------------|---------------------|-------------|
| **Allowed Bots** | `ALLOWED_BOTS` | Only process messages from these bot IDs |
| **Allowed Users** | `ALLOWED_USERS` | Only process messages from these user IDs |
| **Blocked Users** | `BLOCKED_USERS` | Never process messages from these user IDs |
| **Listen Channels** | `LISTEN_CHANNELS` | Only monitor these channel IDs |

### Filter Priority:
1. Blocked users (always rejected)
2. Channel filtering
3. Bot/User whitelist

## 💻 Running the Application

### Development Mode
```bash
npm run start:dev
```

### Production Mode
```bash
npm run build
npm run start:prod
```

### Debug Mode
```bash
npm run start:debug
```

## 🐳 Docker Deployment

### Using Docker
```bash
# Build image
docker build -t discord-bot .

# Run container
docker run -d \
  --name discord-bot \
  --env-file .env \
  --restart unless-stopped \
  discord-bot
```

### Using Docker Compose
```bash
docker-compose up -d
```

## 🚀 PM2 Deployment

### Local PM2
```bash
# Install PM2 globally
npm install -g pm2

# Build application
npm run build

# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save
pm2 startup
```

### PM2 Commands
```bash
pm2 status          # Check status
pm2 logs discord-bot # View logs
pm2 reload discord-bot # Reload without downtime
pm2 stop discord-bot   # Stop bot
pm2 delete discord-bot # Remove from PM2
```

## 🌐 WebSocket Integration

Connect to the bot's WebSocket server for real-time message streaming:

```javascript
const io = require('socket.io-client');
const socket = io('http://localhost:3000');

socket.on('connection', (data) => {
  console.log('Connected:', data);
});

socket.on('discord:message', (message) => {
  console.log('Discord message:', message);
  // Message object contains:
  // - id, content, author, channel, guild
  // - timestamp, attachments, embeds
});
```

## 📊 Rate Limiting

Default limits (configurable in `src/config/discord.config.ts`):
- **Max messages per minute**: 60
- **Max commands per minute**: 20

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov

# Watch mode
npm run test:watch
```

## 🎨 Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format
```

## 📁 Project Structure

```
listenDCbot/
├── src/
│   ├── discord/              # Discord bot core
│   │   ├── discord.module.ts
│   │   ├── discord.service.ts   # Bot client & filtering
│   │   ├── discord.gateway.ts   # WebSocket gateway
│   │   ├── dto/
│   │   │   └── message.dto.ts   # Message validation
│   │   └── interfaces/
│   │       └── discord-config.interface.ts
│   ├── handlers/             # Message processing
│   │   ├── handlers.module.ts
│   │   ├── message.handler.ts   # Message routing
│   │   └── command.handler.ts   # Command processing
│   ├── config/
│   │   └── discord.config.ts    # Configuration
│   ├── app.module.ts         # Root module
│   └── main.ts              # Entry point
├── .env                     # Environment variables
├── .env.example            # Example configuration
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker Compose setup
├── ecosystem.config.js     # PM2 configuration
├── package.json           # Dependencies
└── README.md             # Documentation
```

## 🔧 Troubleshooting

### Bot Not Responding
- ✅ Verify `MESSAGE CONTENT INTENT` is enabled in Discord Developer Portal
- ✅ Check bot has proper permissions in Discord server
- ✅ Verify channel IDs in `LISTEN_CHANNELS` are correct
- ✅ Check logs: `pm2 logs discord-bot` or `docker logs discord-bot`

### Connection Issues
- ✅ Verify `DISCORD_TOKEN` is correct
- ✅ Check internet connectivity
- ✅ Ensure firewall allows Discord connections

### Port Already in Use
- Change `PORT` in `.env` file
- Or kill existing process: `lsof -i :3000` then `kill -9 <PID>`

### Rate Limiting
- Adjust limits in `src/config/discord.config.ts`
- Monitor logs for rate limit warnings

## 🔒 Security Best Practices

1. **Never commit `.env` file** - Always use `.env.example` as template
2. **Rotate tokens regularly** - Regenerate if exposed
3. **Use environment variables** in production
4. **Enable only necessary permissions** for bot
5. **Implement user permission checks** for admin commands
6. **Monitor bot activity** through logs

## 📈 Monitoring

### Health Check Endpoint
```bash
curl http://localhost:3000/health
```

### Metrics to Monitor
- Message processing rate
- Command usage statistics
- Error rates
- Memory usage
- Response times

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📝 License

This project is licensed under the ISC License.

## 🆘 Support

- Create an issue on GitHub
- Join our Discord server: [link]
- Email: support@example.com

## 🔄 Changelog

### v1.0.0 (2025-09-09)
- Initial release
- Basic message filtering
- Command system
- WebSocket gateway
- Rate limiting

## 🎯 Roadmap

- [ ] Database integration for persistent filters
- [ ] Web dashboard for configuration
- [ ] Advanced message analytics
- [ ] Multi-server support
- [ ] Slash command support
- [ ] Voice channel monitoring
- [ ] Message logging to database
- [ ] Auto-moderation features

---

Made with ❤️ using NestJS and Discord.js