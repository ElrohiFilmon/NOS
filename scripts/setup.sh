#!/bin/bash

# ============================================
# NOS Development Setup Script
# Sets up local development environment
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     NOS - Development Setup              ║${NC}"
echo -e "${CYAN}║     Notes On Steroids                    ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"
echo ""

# Check if whiptail is available
HAS_WHIPTAIL=false
if command -v whiptail &> /dev/null; then
    HAS_WHIPTAIL=true
fi

# Function to prompt for input
prompt_input() {
    local prompt=$1
    local default=$2
    local var_name=$3
    
    if [ "$HAS_WHIPTAIL" = true ]; then
        result=$(whiptail --inputbox "$prompt" 8 60 "$default" 3>&1 1>&2 2>&3) || true
    else
        read -p "$prompt [$default]: " result
        result=${result:-$default}
    fi
    
    eval "$var_name='$result'"
}

# Function to confirm
confirm() {
    local prompt=$1
    
    if [ "$HAS_WHIPTAIL" = true ]; then
        whiptail --yesno "$prompt" 8 60
        return $?
    else
        read -p "$prompt (y/n): " -n 1 -r
        echo
        [[ $REPLY =~ ^[Yy]$ ]]
        return $?
    fi
}

# ============================================
# Step 1: Check Prerequisites
# ============================================
echo -e "${BLUE}[1/7] Checking prerequisites...${NC}"

# Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found. Please install Node.js 18+${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}✗ Node.js 18+ required (found: $(node -v))${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}✗ npm not found${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm $(npm -v)${NC}"

# Git
if ! command -v git &> /dev/null; then
    echo -e "${YELLOW}! Git not found (optional)${NC}"
else
    echo -e "${GREEN}✓ Git $(git --version | cut -d' ' -f3)${NC}"
fi

# ============================================
# Step 2: Install Dependencies
# ============================================
echo ""
echo -e "${BLUE}[2/7] Installing dependencies...${NC}"

npm install

echo -e "${GREEN}✓ Dependencies installed${NC}"

# ============================================
# Step 3: Configure Environment
# ============================================
echo ""
echo -e "${BLUE}[3/7] Configuring environment...${NC}"

if [ -f ".dev.vars" ]; then
    echo -e "${YELLOW}! .dev.vars already exists${NC}"
    if confirm "Overwrite existing .dev.vars?"; then
        rm .dev.vars
    else
        echo "Keeping existing configuration"
    fi
fi

if [ ! -f ".dev.vars" ]; then
    echo ""
    echo "Please provide your Gemini API key."
    echo "Get one at: https://ai.google.dev/"
    echo ""
    
    prompt_input "Enter your GEMINI_API_KEY:" "" GEMINI_KEY
    
    if [ -n "$GEMINI_KEY" ]; then
        echo "GEMINI_API_KEY=$GEMINI_KEY" > .dev.vars
        echo -e "${GREEN}✓ .dev.vars created${NC}"
    else
        echo "GEMINI_API_KEY=your_api_key_here" > .dev.vars
        echo -e "${YELLOW}! .dev.vars created with placeholder - update before using AI features${NC}"
    fi
fi

# Ensure .dev.vars is in .gitignore
if [ -f ".gitignore" ]; then
    if ! grep -q "\.dev\.vars" .gitignore; then
        echo ".dev.vars" >> .gitignore
        echo -e "${GREEN}✓ Added .dev.vars to .gitignore${NC}"
    fi
fi

# ============================================
# Step 4: Setup Database
# ============================================
echo ""
echo -e "${BLUE}[4/7] Setting up database...${NC}"

# Check if D1 database exists locally
if [ -d ".wrangler/state/v3/d1" ]; then
    echo -e "${YELLOW}! Local database already exists${NC}"
    if confirm "Reset local database?"; then
        rm -rf .wrangler/state/v3/d1
        echo "Database reset"
    fi
fi

# Apply migrations
echo "Applying migrations..."
npx wrangler d1 migrations apply nos-db --local 2>/dev/null || {
    echo -e "${YELLOW}! Migration may have failed - database might need creation${NC}"
    echo "Creating database..."
    npx wrangler d1 create nos-db --local 2>/dev/null || true
    npx wrangler d1 migrations apply nos-db --local || true
}

echo -e "${GREEN}✓ Database configured${NC}"

# ============================================
# Step 5: Build TailwindCSS
# ============================================
echo ""
echo -e "${BLUE}[5/7] Building TailwindCSS...${NC}"

npx tailwindcss -i ./public/styles/input.css -o ./public/styles/output.css

echo -e "${GREEN}✓ TailwindCSS built${NC}"

# ============================================
# Step 6: Verify TypeScript
# ============================================
echo ""
echo -e "${BLUE}[6/7] Verifying TypeScript...${NC}"

if npx tsc --noEmit; then
    echo -e "${GREEN}✓ TypeScript compilation successful${NC}"
else
    echo -e "${YELLOW}! TypeScript has errors - fix before deploying${NC}"
fi

# ============================================
# Step 7: Test Server
# ============================================
echo ""
echo -e "${BLUE}[7/7] Testing development server...${NC}"

# Start server in background
npm run dev &
SERVER_PID=$!

# Wait for server to start
echo "Waiting for server to start..."
sleep 5

# Test health endpoint
if curl -s http://localhost:8787/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Development server is working${NC}"
else
    echo -e "${YELLOW}! Could not verify server - check manually${NC}"
fi

# Stop the server
kill $SERVER_PID 2>/dev/null || true

# ============================================
# Complete
# ============================================
echo ""
echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     Setup Complete! 🎉                   ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo "Available commands:"
echo ""
echo -e "  ${GREEN}npm run dev${NC}        Start development server"
echo -e "  ${GREEN}npm run deploy${NC}     Deploy to Cloudflare Workers"
echo -e "  ${GREEN}npm run test${NC}       Run tests"
echo -e "  ${GREEN}npm run db:studio${NC}  Open Drizzle Studio"
echo ""
echo "Development server: http://localhost:8787"
echo ""
echo -e "${BLUE}Happy coding! 🚀${NC}"
