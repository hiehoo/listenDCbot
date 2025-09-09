#!/bin/bash

# Discord Bot Deployment Script
# This script helps deploy the bot using either PM2 or Docker

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_message() {
    echo -e "${2}${1}${NC}"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check environment file
check_env() {
    if [ ! -f .env ]; then
        print_message "⚠️  .env file not found!" "$YELLOW"
        if [ -f .env.example ]; then
            print_message "Creating .env from .env.example..." "$YELLOW"
            cp .env.example .env
            print_message "✅ .env file created. Please edit it with your Discord bot credentials." "$GREEN"
            print_message "Edit .env file and run this script again." "$YELLOW"
            exit 1
        else
            print_message "❌ No .env.example file found. Please create .env file manually." "$RED"
            exit 1
        fi
    fi
    
    # Check if DISCORD_TOKEN is set
    if ! grep -q "DISCORD_TOKEN=.*[^_here]$" .env; then
        print_message "⚠️  DISCORD_TOKEN not configured in .env file!" "$YELLOW"
        print_message "Please add your Discord bot token to .env file." "$YELLOW"
        exit 1
    fi
}

# Function to deploy with PM2
deploy_pm2() {
    print_message "🚀 Deploying with PM2..." "$GREEN"
    
    # Check if PM2 is installed
    if ! command_exists pm2; then
        print_message "PM2 not found. Installing PM2 globally..." "$YELLOW"
        npm install -g pm2
    fi
    
    # Install dependencies
    print_message "📦 Installing dependencies..." "$GREEN"
    npm ci --only=production
    
    # Build the application
    print_message "🏗️  Building application..." "$GREEN"
    npm run build
    
    # Create logs directory
    mkdir -p logs
    
    # Stop existing PM2 process if exists
    pm2 stop discord-bot 2>/dev/null || true
    pm2 delete discord-bot 2>/dev/null || true
    
    # Start with PM2
    print_message "▶️  Starting application with PM2..." "$GREEN"
    pm2 start ecosystem.config.js --env production
    
    # Save PM2 configuration
    pm2 save
    
    # Setup startup script
    print_message "⚙️  Setting up PM2 startup script..." "$GREEN"
    pm2 startup
    
    # Show status
    pm2 status
    
    print_message "✅ Bot deployed successfully with PM2!" "$GREEN"
    print_message "📋 Useful PM2 commands:" "$YELLOW"
    echo "  pm2 status         - Check bot status"
    echo "  pm2 logs           - View logs"
    echo "  pm2 restart discord-bot - Restart bot"
    echo "  pm2 stop discord-bot    - Stop bot"
    echo "  pm2 monit          - Monitor bot"
}

# Function to deploy with Docker
deploy_docker() {
    print_message "🐳 Deploying with Docker..." "$GREEN"
    
    # Check if Docker is installed
    if ! command_exists docker; then
        print_message "❌ Docker is not installed. Please install Docker first." "$RED"
        exit 1
    fi
    
    # Check if Docker Compose is installed
    if ! command_exists docker-compose; then
        print_message "❌ Docker Compose is not installed. Please install Docker Compose first." "$RED"
        exit 1
    fi
    
    # Create logs directory
    mkdir -p logs
    
    # Stop existing containers
    print_message "🛑 Stopping existing containers..." "$YELLOW"
    docker-compose down
    
    # Build and start containers
    print_message "🏗️  Building Docker image..." "$GREEN"
    docker-compose build --no-cache
    
    print_message "▶️  Starting containers..." "$GREEN"
    docker-compose up -d
    
    # Show container status
    docker-compose ps
    
    print_message "✅ Bot deployed successfully with Docker!" "$GREEN"
    print_message "📋 Useful Docker commands:" "$YELLOW"
    echo "  docker-compose ps       - Check container status"
    echo "  docker-compose logs -f  - View logs"
    echo "  docker-compose restart  - Restart containers"
    echo "  docker-compose stop     - Stop containers"
    echo "  docker-compose down     - Stop and remove containers"
}

# Function to deploy with Docker (standalone)
deploy_docker_standalone() {
    print_message "🐳 Deploying with Docker (standalone)..." "$GREEN"
    
    # Check if Docker is installed
    if ! command_exists docker; then
        print_message "❌ Docker is not installed. Please install Docker first." "$RED"
        exit 1
    fi
    
    # Create logs directory
    mkdir -p logs
    
    # Build Docker image
    print_message "🏗️  Building Docker image..." "$GREEN"
    docker build -t discord-bot .
    
    # Stop and remove existing container
    docker stop discord-bot 2>/dev/null || true
    docker rm discord-bot 2>/dev/null || true
    
    # Run container
    print_message "▶️  Starting container..." "$GREEN"
    docker run -d \
        --name discord-bot \
        --restart unless-stopped \
        --env-file .env \
        -v $(pwd)/logs:/app/logs \
        -p ${PORT:-3000}:${PORT:-3000} \
        discord-bot
    
    # Show container status
    docker ps | grep discord-bot
    
    print_message "✅ Bot deployed successfully with Docker!" "$GREEN"
    print_message "📋 Useful Docker commands:" "$YELLOW"
    echo "  docker ps              - Check container status"
    echo "  docker logs -f discord-bot - View logs"
    echo "  docker restart discord-bot - Restart container"
    echo "  docker stop discord-bot    - Stop container"
}

# Main menu
show_menu() {
    clear
    print_message "========================================" "$GREEN"
    print_message "     Discord Bot Deployment Script      " "$GREEN"
    print_message "========================================" "$GREEN"
    echo ""
    echo "Choose deployment method:"
    echo "1) Deploy with PM2 (Recommended for VPS)"
    echo "2) Deploy with Docker Compose"
    echo "3) Deploy with Docker (Standalone)"
    echo "4) Check deployment status"
    echo "5) View logs"
    echo "6) Stop bot"
    echo "7) Exit"
    echo ""
    read -p "Enter your choice [1-7]: " choice
}

# Function to check deployment status
check_status() {
    print_message "📊 Checking deployment status..." "$GREEN"
    
    # Check PM2
    if command_exists pm2; then
        print_message "\n--- PM2 Status ---" "$YELLOW"
        pm2 status discord-bot 2>/dev/null || print_message "No PM2 process found" "$RED"
    fi
    
    # Check Docker
    if command_exists docker; then
        print_message "\n--- Docker Status ---" "$YELLOW"
        docker ps | grep discord-bot || print_message "No Docker container found" "$RED"
    fi
}

# Function to view logs
view_logs() {
    print_message "📜 Choose log source:" "$GREEN"
    echo "1) PM2 logs"
    echo "2) Docker logs"
    echo "3) File logs (./logs/)"
    read -p "Enter choice [1-3]: " log_choice
    
    case $log_choice in
        1)
            if command_exists pm2; then
                pm2 logs discord-bot
            else
                print_message "PM2 not found" "$RED"
            fi
            ;;
        2)
            if command_exists docker; then
                docker logs -f discord-bot
            else
                print_message "Docker not found" "$RED"
            fi
            ;;
        3)
            if [ -d logs ]; then
                tail -f logs/*.log
            else
                print_message "No log files found" "$RED"
            fi
            ;;
        *)
            print_message "Invalid choice" "$RED"
            ;;
    esac
}

# Function to stop bot
stop_bot() {
    print_message "🛑 Stopping bot..." "$YELLOW"
    
    # Stop PM2
    if command_exists pm2; then
        pm2 stop discord-bot 2>/dev/null && print_message "PM2 process stopped" "$GREEN" || true
    fi
    
    # Stop Docker
    if command_exists docker; then
        docker stop discord-bot 2>/dev/null && print_message "Docker container stopped" "$GREEN" || true
        docker-compose stop 2>/dev/null || true
    fi
}

# Main execution
main() {
    # Check environment file first
    check_env
    
    # Show menu and handle choice
    show_menu
    
    case $choice in
        1)
            deploy_pm2
            ;;
        2)
            deploy_docker
            ;;
        3)
            deploy_docker_standalone
            ;;
        4)
            check_status
            ;;
        5)
            view_logs
            ;;
        6)
            stop_bot
            ;;
        7)
            print_message "👋 Goodbye!" "$GREEN"
            exit 0
            ;;
        *)
            print_message "❌ Invalid choice!" "$RED"
            exit 1
            ;;
    esac
    
    echo ""
    read -p "Press Enter to continue..."
    main
}

# Run main function
main