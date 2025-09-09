module.exports = {
  apps: [
    {
      name: 'discord-bot',
      script: './dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      
      // Environment variables
      env: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 3000,
      },
      
      // Logging configuration
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      
      // Advanced PM2 features
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 4000,
      
      // Graceful shutdown
      kill_timeout: 5000,
      listen_timeout: 3000,
      
      // Monitoring
      instance_var: 'INSTANCE_ID',
      
      // Node.js arguments
      node_args: '--max-old-space-size=1024',
      
      // Application behavior
      wait_ready: true,
      autorestart: true,
      cron_restart: '0 2 * * *', // Restart daily at 2 AM
      
      // Environment specific configurations
      env_production: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || 3000,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: process.env.PORT || 3000,
        watch: ['dist'],
        ignore_watch: ['node_modules', 'logs'],
      },
      env_staging: {
        NODE_ENV: 'staging',
        PORT: process.env.PORT || 3001,
      },
    },
  ],

  // Deploy configuration (optional)
  deploy: {
    production: {
      user: 'nodejs',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:yourusername/listendcbot.git',
      path: '/var/www/discord-bot',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': '',
      ssh_options: 'StrictHostKeyChecking=no',
    },
    staging: {
      user: 'nodejs',
      host: 'staging.your-server.com',
      ref: 'origin/develop',
      repo: 'git@github.com:yourusername/listendcbot.git',
      path: '/var/www/discord-bot-staging',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env staging',
      ssh_options: 'StrictHostKeyChecking=no',
    },
  },
};