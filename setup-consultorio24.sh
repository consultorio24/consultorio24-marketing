#!/bin/bash
REPO_DIR="$HOME/Desktop/consultorio24"
FILES_DIR="$HOME/Desktop/Claude/files"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

echo "🚀 Consultorio24 — Setup"
echo "Repo:  $REPO_DIR"
echo "Files: $FILES_DIR"

[ ! -d "$REPO_DIR" ] && echo -e "${RED}✗ No existe: $REPO_DIR${NC}" && exit 1
[ ! -d "$FILES_DIR" ] && echo -e "${RED}✗ No existe: $FILES_DIR${NC}" && exit 1

cp_file() {
  [ ! -f "$1" ] && echo -e "${YELLOW}⚠ No encontrado: $(basename $1)${NC}" && return
  mkdir -p "$(dirname "$2")"
  cp "$1" "$2"
  echo -e "${GREEN}✓${NC} $(basename $1)"
}

F="$FILES_DIR/mnt/user-data/outputs"
R="$REPO_DIR"

cp_file "$F/[username]/page.tsx"                        "$R/app/[username]/page.tsx"
cp_file "$F/mis-citas/page.tsx"                         "$R/app/mis-citas/page.tsx"
cp_file "$F/directorio/page.tsx"                        "$R/app/directorio/page.tsx"
cp_file "$F/onboarding/page.tsx"                        "$R/app/onboarding/page.tsx"
cp_file "$F/dashboard/page.tsx"                         "$R/app/dashboard/page.tsx"
cp_file "$F/api/specialists/route.ts"                   "$R/app/api/specialists/route.ts"
cp_file "$F/api/specialists/[username]/route.ts"        "$R/app/api/specialists/[username]/route.ts"
cp_file "$F/api/specialists/register/route.ts"          "$R/app/api/specialists/register/route.ts"
cp_file "$F/api/cal/slots/route.ts"                     "$R/app/api/cal/slots/route.ts"
cp_file "$F/api/checkout/route.ts"                      "$R/app/api/checkout/route.ts"
cp_file "$F/api/appointments/route.ts"                  "$R/app/api/appointments/route.ts"
cp_file "$F/api/appointments/[id]/cancel/route.ts"      "$R/app/api/appointments/[id]/cancel/route.ts"
cp_file "$F/api/appointments/[id]/refund/route.ts"      "$R/app/api/appointments/[id]/refund/route.ts"
cp_file "$F/api/auth/otp/send/route.ts"                 "$R/app/api/auth/otp/send/route.ts"
cp_file "$F/api/auth/otp/verify/route.ts"               "$R/app/api/auth/otp/verify/route.ts"
cp_file "$F/api/stripe/connect/route.ts"                "$R/app/api/stripe/connect/route.ts"
cp_file "$F/api/dashboard/route.ts"                     "$R/app/api/dashboard/route.ts"
cp_file "$F/api/webhooks/stripe/route.ts"               "$R/app/api/webhooks/stripe/route.ts"
cp_file "$F/api/webhooks/cal/route.ts"                  "$R/app/api/webhooks/cal/route.ts"
cp_file "$F/api/cron/route.ts"                          "$R/app/api/cron/route.ts"
cp_file "$F/lib/db/supabase.ts"                         "$R/lib/db/supabase.ts"
cp_file "$F/lib/daily.ts"                               "$R/lib/daily.ts"
cp_file "$F/lib/email.ts"                               "$R/lib/email.ts"
cp_file "$F/lib/email-internal.ts"                      "$R/lib/email-internal.ts"
cp_file "$F/lib/state-machine/index.ts"                 "$R/lib/state-machine/index.ts"
cp_file "$F/next.config.js"                             "$R/next.config.js"
cp_file "$F/vercel.json"                                "$R/vercel.json"
cp_file "$F/supabase/schema.sql"                        "$R/supabase/schema.sql"
cp_file "$F/CONTEXT.md"                                 "$R/CONTEXT.md"

echo ""
echo "📦 Instalando dependencias..."
cd "$R"
npm install stripe @supabase/supabase-js resend

echo ""
echo "📤 Git commit y push..."
git add -A
git status --short
echo ""
read -p "¿Hacer push ahora? (s/n): " C
if [[ "$C" == "s" ]]; then
  git commit -m "feat: backend completo conectado a datos reales"
  git push origin main
  echo -e "${GREEN}✅ Push listo — Vercel deployando en ~40s${NC}"
fi
