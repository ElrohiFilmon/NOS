#!/bin/bash

# ============================================
# NOS Security Check Suite
# Interactive security auditing with whiptail
# ============================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if whiptail is installed
check_whiptail() {
    if ! command -v whiptail &> /dev/null; then
        echo -e "${YELLOW}Installing whiptail...${NC}"
        if [[ "$OSTYPE" == "darwin"* ]]; then
            brew install newt
        elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
            sudo apt-get update && sudo apt-get install -y whiptail
        fi
    fi
}

# Initialize results file
RESULTS_FILE="security-report-$(date +%Y%m%d-%H%M%S).md"
init_report() {
    cat > "$RESULTS_FILE" << EOF
# NOS Security Audit Report

**Date:** $(date)
**Project:** NOS (Notes On Steroids)
**Auditor:** Automated Security Check

---

## Summary

EOF
}

# Counter for issues
CRITICAL_COUNT=0
HIGH_COUNT=0
MEDIUM_COUNT=0
LOW_COUNT=0

log_finding() {
    local severity=$1
    local title=$2
    local description=$3
    local remediation=$4
    
    case $severity in
        "CRITICAL") ((CRITICAL_COUNT++)) ;;
        "HIGH") ((HIGH_COUNT++)) ;;
        "MEDIUM") ((MEDIUM_COUNT++)) ;;
        "LOW") ((LOW_COUNT++)) ;;
    esac
    
    cat >> "$RESULTS_FILE" << EOF

### [$severity] $title

**Description:** $description

**Remediation:** $remediation

---
EOF
}

# ============================================
# Security Checks
# ============================================

check_secrets_in_code() {
    echo -e "${BLUE}Checking for hardcoded secrets...${NC}"
    
    local patterns=(
        "GEMINI_API_KEY.*=.*['\"][^'\"]+['\"]"
        "api[_-]?key.*=.*['\"][^'\"]+['\"]"
        "secret.*=.*['\"][^'\"]+['\"]"
        "password.*=.*['\"][^'\"]+['\"]"
        "token.*=.*['\"][^'\"]+['\"]"
        "Bearer [A-Za-z0-9_-]+"
        "-----BEGIN.*PRIVATE KEY-----"
    )
    
    local found=0
    for pattern in "${patterns[@]}"; do
        if grep -rni "$pattern" --include="*.ts" --include="*.js" --include="*.json" . 2>/dev/null | grep -v node_modules | grep -v ".git" | grep -v "package-lock"; then
            found=1
        fi
    done
    
    if [ $found -eq 1 ]; then
        log_finding "CRITICAL" "Hardcoded Secrets Found" \
            "Hardcoded API keys, passwords, or tokens detected in source code" \
            "Move all secrets to environment variables or secret manager"
        return 1
    fi
    
    echo -e "${GREEN}✓ No hardcoded secrets found${NC}"
    return 0
}

check_env_files() {
    echo -e "${BLUE}Checking environment file security...${NC}"
    
    # Check if .env files are in .gitignore
    if [ -f ".gitignore" ]; then
        if ! grep -q "\.env" .gitignore && ! grep -q "\.dev\.vars" .gitignore; then
            log_finding "HIGH" "Environment Files Not Ignored" \
                ".env and .dev.vars files are not in .gitignore" \
                "Add .env* and .dev.vars to .gitignore"
            return 1
        fi
    fi
    
    # Check if .env files are committed
    if git ls-files | grep -E "\.env$|\.dev\.vars$" 2>/dev/null; then
        log_finding "CRITICAL" "Environment Files Committed" \
            "Environment files containing secrets are tracked in git" \
            "Remove from git history using git filter-branch or BFG Repo-Cleaner"
        return 1
    fi
    
    echo -e "${GREEN}✓ Environment files properly secured${NC}"
    return 0
}

check_dependencies() {
    echo -e "${BLUE}Checking for vulnerable dependencies...${NC}"
    
    if [ -f "package.json" ]; then
        local audit_result
        audit_result=$(npm audit --json 2>/dev/null || true)
        
        local critical=$(echo "$audit_result" | jq '.metadata.vulnerabilities.critical // 0' 2>/dev/null || echo "0")
        local high=$(echo "$audit_result" | jq '.metadata.vulnerabilities.high // 0' 2>/dev/null || echo "0")
        
        if [ "$critical" -gt 0 ]; then
            log_finding "CRITICAL" "Critical Dependency Vulnerabilities" \
                "$critical critical vulnerabilities found in npm dependencies" \
                "Run 'npm audit fix' or update vulnerable packages"
            return 1
        elif [ "$high" -gt 0 ]; then
            log_finding "HIGH" "High Severity Dependency Vulnerabilities" \
                "$high high severity vulnerabilities found in npm dependencies" \
                "Run 'npm audit fix' or update vulnerable packages"
            return 1
        fi
    fi
    
    echo -e "${GREEN}✓ Dependencies secure${NC}"
    return 0
}

check_cors_config() {
    echo -e "${BLUE}Checking CORS configuration...${NC}"
    
    if [ -f "src/index.ts" ]; then
        # Check for wildcard CORS
        if grep -q "origin: '\*'" src/index.ts || grep -q 'origin: "*"' src/index.ts; then
            log_finding "MEDIUM" "Permissive CORS Configuration" \
                "CORS allows all origins (*) which may expose API to unauthorized access" \
                "Restrict CORS to specific trusted domains in production"
        fi
        
        # Check for credentials with wildcard
        if grep -q "credentials: true" src/index.ts && grep -q "origin: '\*'" src/index.ts; then
            log_finding "HIGH" "CORS Credentials with Wildcard" \
                "CORS allows credentials with wildcard origin" \
                "Never use credentials: true with origin: '*'"
            return 1
        fi
    fi
    
    echo -e "${GREEN}✓ CORS configuration checked${NC}"
    return 0
}

check_input_validation() {
    echo -e "${BLUE}Checking input validation...${NC}"
    
    # Check for direct SQL queries (potential injection)
    if grep -rn "\.raw\|\.execute\|sql\`" --include="*.ts" src/ 2>/dev/null | grep -v "drizzle"; then
        log_finding "HIGH" "Potential SQL Injection Risk" \
            "Raw SQL queries detected - ensure proper parameterization" \
            "Use Drizzle ORM's parameterized queries instead of raw SQL"
    fi
    
    # Check for eval usage
    if grep -rn "eval(" --include="*.ts" --include="*.js" src/ 2>/dev/null; then
        log_finding "CRITICAL" "Dangerous eval() Usage" \
            "eval() can execute arbitrary code and is a security risk" \
            "Remove eval() and use safer alternatives"
        return 1
    fi
    
    echo -e "${GREEN}✓ Input validation checked${NC}"
    return 0
}

check_error_handling() {
    echo -e "${BLUE}Checking error handling...${NC}"
    
    # Check for stack traces in responses
    if grep -rn "error\.stack\|err\.stack" --include="*.ts" src/ 2>/dev/null | grep -v "console"; then
        log_finding "MEDIUM" "Stack Traces May Be Exposed" \
            "Stack traces might be sent in API responses" \
            "Ensure stack traces are only logged, not returned to clients"
    fi
    
    # Check for generic error handling
    if ! grep -rn "try.*catch\|\.catch" --include="*.ts" src/ 2>/dev/null | head -1 > /dev/null; then
        log_finding "MEDIUM" "Limited Error Handling" \
            "Error handling may be insufficient" \
            "Add try-catch blocks around async operations"
    fi
    
    echo -e "${GREEN}✓ Error handling checked${NC}"
    return 0
}

check_https_enforcement() {
    echo -e "${BLUE}Checking HTTPS enforcement...${NC}"
    
    # Check for HTTP URLs in code
    if grep -rn "http://" --include="*.ts" --include="*.js" src/ 2>/dev/null | grep -v "localhost" | grep -v "127.0.0.1"; then
        log_finding "MEDIUM" "Non-HTTPS URLs Found" \
            "HTTP URLs detected in source code" \
            "Use HTTPS for all external connections"
    fi
    
    echo -e "${GREEN}✓ HTTPS enforcement checked${NC}"
    return 0
}

check_security_headers() {
    echo -e "${BLUE}Checking security headers...${NC}"
    
    if [ -f "src/index.ts" ]; then
        local missing_headers=()
        
        if ! grep -q "X-Content-Type-Options" src/index.ts; then
            missing_headers+=("X-Content-Type-Options")
        fi
        
        if ! grep -q "X-Frame-Options\|frame-ancestors" src/index.ts; then
            missing_headers+=("X-Frame-Options")
        fi
        
        if ! grep -q "X-XSS-Protection" src/index.ts; then
            missing_headers+=("X-XSS-Protection")
        fi
        
        if [ ${#missing_headers[@]} -gt 0 ]; then
            log_finding "MEDIUM" "Missing Security Headers" \
                "Missing headers: ${missing_headers[*]}" \
                "Add security headers middleware to protect against common attacks"
        fi
    fi
    
    echo -e "${GREEN}✓ Security headers checked${NC}"
    return 0
}

check_rate_limiting() {
    echo -e "${BLUE}Checking rate limiting...${NC}"
    
    if [ -f "src/index.ts" ]; then
        if ! grep -qi "rate.*limit\|throttle" src/index.ts src/routes/*.ts 2>/dev/null; then
            log_finding "MEDIUM" "No Rate Limiting Detected" \
                "API endpoints may be vulnerable to abuse without rate limiting" \
                "Implement rate limiting middleware to prevent DoS attacks"
        fi
    fi
    
    echo -e "${GREEN}✓ Rate limiting checked${NC}"
    return 0
}

check_logging() {
    echo -e "${BLUE}Checking logging practices...${NC}"
    
    # Check for sensitive data in logs
    if grep -rn "console\.log.*password\|console\.log.*secret\|console\.log.*token\|console\.log.*api.*key" \
        --include="*.ts" --include="*.js" src/ 2>/dev/null; then
        log_finding "HIGH" "Sensitive Data in Logs" \
            "Potentially sensitive data may be logged" \
            "Remove logging of sensitive information"
        return 1
    fi
    
    echo -e "${GREEN}✓ Logging practices checked${NC}"
    return 0
}

# ============================================
# Interactive Menu
# ============================================

run_all_checks() {
    echo ""
    echo "========================================"
    echo "  NOS Security Audit - Running All Checks"
    echo "========================================"
    echo ""
    
    check_secrets_in_code || true
    check_env_files || true
    check_dependencies || true
    check_cors_config || true
    check_input_validation || true
    check_error_handling || true
    check_https_enforcement || true
    check_security_headers || true
    check_rate_limiting || true
    check_logging || true
}

show_menu() {
    check_whiptail
    
    while true; do
        CHOICE=$(whiptail --title "NOS Security Check Suite" --menu "Choose a security check to run:" 20 60 12 \
            "1" "🔐 Check for Hardcoded Secrets" \
            "2" "📁 Check Environment File Security" \
            "3" "📦 Check Dependency Vulnerabilities" \
            "4" "🌐 Check CORS Configuration" \
            "5" "🛡️ Check Input Validation" \
            "6" "⚠️ Check Error Handling" \
            "7" "🔒 Check HTTPS Enforcement" \
            "8" "📋 Check Security Headers" \
            "9" "⏱️ Check Rate Limiting" \
            "10" "📝 Check Logging Practices" \
            "A" "🔍 Run ALL Checks" \
            "R" "📊 View Report" \
            "Q" "🚪 Exit" 3>&1 1>&2 2>&3)
        
        exitstatus=$?
        if [ $exitstatus != 0 ]; then
            break
        fi
        
        case $CHOICE in
            1) check_secrets_in_code; read -p "Press enter to continue..." ;;
            2) check_env_files; read -p "Press enter to continue..." ;;
            3) check_dependencies; read -p "Press enter to continue..." ;;
            4) check_cors_config; read -p "Press enter to continue..." ;;
            5) check_input_validation; read -p "Press enter to continue..." ;;
            6) check_error_handling; read -p "Press enter to continue..." ;;
            7) check_https_enforcement; read -p "Press enter to continue..." ;;
            8) check_security_headers; read -p "Press enter to continue..." ;;
            9) check_rate_limiting; read -p "Press enter to continue..." ;;
            10) check_logging; read -p "Press enter to continue..." ;;
            A) run_all_checks; read -p "Press enter to continue..." ;;
            R) 
                if [ -f "$RESULTS_FILE" ]; then
                    cat "$RESULTS_FILE"
                else
                    echo "No report generated yet. Run checks first."
                fi
                read -p "Press enter to continue..."
                ;;
            Q) break ;;
        esac
    done
}

finalize_report() {
    cat >> "$RESULTS_FILE" << EOF

## Findings Summary

| Severity | Count |
|----------|-------|
| Critical | $CRITICAL_COUNT |
| High | $HIGH_COUNT |
| Medium | $MEDIUM_COUNT |
| Low | $LOW_COUNT |

## Recommendations

1. Address all CRITICAL findings immediately
2. Schedule remediation for HIGH severity issues within 1 week
3. Include MEDIUM issues in next sprint
4. Track LOW issues in backlog

---

*Report generated by NOS Security Check Suite*
EOF

    echo ""
    echo -e "${BLUE}Security report saved to: ${NC}$RESULTS_FILE"
}

# ============================================
# Main
# ============================================

main() {
    init_report
    
    if [ "$1" == "--cli" ] || [ "$1" == "-c" ]; then
        # Non-interactive mode
        run_all_checks
    elif [ "$1" == "--help" ] || [ "$1" == "-h" ]; then
        echo "NOS Security Check Suite"
        echo ""
        echo "Usage: $0 [OPTIONS]"
        echo ""
        echo "Options:"
        echo "  --cli, -c     Run all checks in CLI mode (non-interactive)"
        echo "  --help, -h    Show this help message"
        echo ""
        echo "Without options, starts interactive mode with whiptail menu."
        exit 0
    else
        # Interactive mode
        show_menu
    fi
    
    finalize_report
    
    # Exit with error if critical issues found
    if [ $CRITICAL_COUNT -gt 0 ]; then
        echo -e "${RED}❌ Security audit found $CRITICAL_COUNT critical issues!${NC}"
        exit 1
    elif [ $HIGH_COUNT -gt 0 ]; then
        echo -e "${YELLOW}⚠️ Security audit found $HIGH_COUNT high severity issues${NC}"
        exit 0
    else
        echo -e "${GREEN}✅ Security audit completed successfully${NC}"
        exit 0
    fi
}

main "$@"
