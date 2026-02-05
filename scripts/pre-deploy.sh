#!/bin/bash

# ============================================
# NOS Pre-deployment Validation Script
# Validates environment before deployment
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo "========================================"
echo "  NOS Pre-deployment Validation"
echo "========================================"
echo ""

ERRORS=0
WARNINGS=0

# Function to log results
log_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

log_fail() {
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
}

log_warn() {
    echo -e "${YELLOW}!${NC} $1"
    ((WARNINGS++))
}

# ============================================
# 1. Environment Checks
# ============================================
echo -e "${BLUE}[1/6] Checking environment...${NC}"

# Node.js version
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -ge 18 ]; then
        log_pass "Node.js version: $(node -v)"
    else
        log_fail "Node.js version must be >= 18 (found: $(node -v))"
    fi
else
    log_fail "Node.js not installed"
fi

# npm version
if command -v npm &> /dev/null; then
    log_pass "npm version: $(npm -v)"
else
    log_fail "npm not installed"
fi

# Wrangler
if command -v wrangler &> /dev/null || npx wrangler --version &> /dev/null; then
    log_pass "Wrangler CLI available"
else
    log_fail "Wrangler CLI not available"
fi

# ============================================
# 2. Required Files
# ============================================
echo ""
echo -e "${BLUE}[2/6] Checking required files...${NC}"

REQUIRED_FILES=(
    "package.json"
    "wrangler.toml"
    "tsconfig.json"
    "tailwind.config.js"
    "drizzle.config.ts"
    "src/index.ts"
    "src/db/schema.ts"
    "public/index.html"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        log_pass "$file exists"
    else
        log_fail "$file missing"
    fi
done

# ============================================
# 3. Dependencies
# ============================================
echo ""
echo -e "${BLUE}[3/6] Checking dependencies...${NC}"

if [ -f "package-lock.json" ]; then
    log_pass "package-lock.json exists"
else
    log_warn "package-lock.json missing - run 'npm install'"
fi

if [ -d "node_modules" ]; then
    log_pass "node_modules directory exists"
else
    log_fail "node_modules missing - run 'npm install'"
fi

# Check for vulnerable dependencies
echo "  Running npm audit..."
AUDIT_RESULT=$(npm audit --json 2>/dev/null || echo '{}')
CRITICAL=$(echo "$AUDIT_RESULT" | jq '.metadata.vulnerabilities.critical // 0' 2>/dev/null || echo "0")

if [ "$CRITICAL" -gt 0 ]; then
    log_fail "Found $CRITICAL critical vulnerabilities"
else
    log_pass "No critical vulnerabilities"
fi

# ============================================
# 4. Build Verification
# ============================================
echo ""
echo -e "${BLUE}[4/6] Verifying build...${NC}"

# TypeScript compilation
echo "  Checking TypeScript..."
if npx tsc --noEmit 2>/dev/null; then
    log_pass "TypeScript compilation successful"
else
    log_fail "TypeScript compilation failed"
fi

# TailwindCSS
echo "  Building TailwindCSS..."
if npx tailwindcss -i ./public/styles/input.css -o ./public/styles/output.css --minify 2>/dev/null; then
    log_pass "TailwindCSS build successful"
else
    log_fail "TailwindCSS build failed"
fi

# Check CSS output
if [ -f "public/styles/output.css" ]; then
    CSS_SIZE=$(wc -c < "public/styles/output.css")
    if [ "$CSS_SIZE" -gt 1000 ]; then
        log_pass "CSS output generated (${CSS_SIZE} bytes)"
    else
        log_warn "CSS output seems too small"
    fi
else
    log_fail "CSS output not found"
fi

# ============================================
# 5. Database Checks
# ============================================
echo ""
echo -e "${BLUE}[5/6] Checking database configuration...${NC}"

# Check migrations
if [ -d "migrations" ]; then
    MIGRATION_COUNT=$(find migrations -name "*.sql" | wc -l | tr -d ' ')
    if [ "$MIGRATION_COUNT" -gt 0 ]; then
        log_pass "Found $MIGRATION_COUNT migration file(s)"
    else
        log_warn "No migration files found"
    fi
else
    log_fail "migrations directory not found"
fi

# Check migration journal
if [ -f "migrations/meta/_journal.json" ]; then
    log_pass "Migration journal exists"
else
    log_fail "Migration journal missing"
fi

# Check wrangler.toml for D1 config
if grep -q "d1_databases" wrangler.toml; then
    log_pass "D1 database configured in wrangler.toml"
else
    log_fail "D1 database not configured"
fi

# ============================================
# 6. Environment Variables
# ============================================
echo ""
echo -e "${BLUE}[6/6] Checking environment variables...${NC}"

# Check for .dev.vars (local development)
if [ -f ".dev.vars" ]; then
    log_pass ".dev.vars exists for local development"
    
    # Check for required variables
    if grep -q "GEMINI_API_KEY" .dev.vars; then
        log_pass "GEMINI_API_KEY configured in .dev.vars"
    else
        log_warn "GEMINI_API_KEY not found in .dev.vars"
    fi
else
    log_warn ".dev.vars not found (needed for local development)"
fi

# Check .gitignore
if [ -f ".gitignore" ]; then
    if grep -q "\.dev\.vars" .gitignore || grep -q "\.env" .gitignore; then
        log_pass "Environment files in .gitignore"
    else
        log_fail "Environment files NOT in .gitignore - security risk!"
    fi
fi

# ============================================
# Summary
# ============================================
echo ""
echo "========================================"
echo "  Validation Summary"
echo "========================================"
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✅ All checks passed! Ready for deployment.${NC}"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠️ Passed with $WARNINGS warning(s). Review before deploying.${NC}"
    exit 0
else
    echo -e "${RED}❌ Found $ERRORS error(s) and $WARNINGS warning(s).${NC}"
    echo -e "${RED}   Fix errors before deploying.${NC}"
    exit 1
fi
