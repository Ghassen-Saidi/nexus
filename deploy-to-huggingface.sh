#!/bin/bash

# Deployment Script for Nexus OS Backend to Hugging Face Space
# This script copies all fixed files to your local Hugging Face Space repository

set -e  # Exit on any error

echo "🚀 Nexus OS Backend - Deployment Script"
echo "======================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if the space directory exists
if [ ! -d "nexus-updated-backend" ]; then
    echo -e "${RED}❌ Error: nexus-updated-backend directory not found${NC}"
    echo "Please clone your Hugging Face Space first:"
    echo "  git clone https://huggingface.co/spaces/anu-bis/nexus-updated-backend"
    exit 1
fi

echo -e "${YELLOW}📦 Copying fixed files to nexus-updated-backend...${NC}"

# Create llm directory if it doesn't exist
mkdir -p nexus-updated-backend/llm

# Copy files
echo "  → Copying llm/ folder..."
cp -r /home/z/my-project/hf-space/llm/* nexus-updated-backend/llm/

echo "  → Copying telegram/bot.py..."
cp /home/z/my-project/hf-space/telegram/bot.py nexus-updated-backend/telegram/

echo "  → Copying tools/ files..."
cp /home/z/my-project/hf-space/tools/*.py nexus-updated-backend/tools/

echo "  → Copying app.py..."
cp /home/z/my-project/hf-space/app.py nexus-updated-backend/

echo "  → Copying requirements.txt..."
cp /home/z/my-project/hf-space/requirements.txt nexus-updated-backend/

echo -e "${GREEN}✅ All files copied successfully!${NC}"
echo ""
echo "📝 Next steps:"
echo "  1. cd nexus-updated-backend"
echo "  2. git add ."
echo "  3. git commit -m \"Fix: All LangChain, dependency, import, and syntax issues resolved\""
echo "  4. git push"
echo ""
echo "⏱️  Your Space will rebuild in 2-5 minutes after pushing."
echo "🧪 Verify deployment with: curl https://anu-bis-nexus-updated-backend.hf.space/"
echo ""
