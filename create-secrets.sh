#!/usr/bin/env bash
# Creates the 3 secret files Docker Compose needs, with random values.
# Usage:  ./create-secrets.sh
# Files that already exist are left alone (so your passwords don't change by accident).
set -e
cd "$(dirname "$0")"
mkdir -p secrets
chmod 700 secrets          # only you can open the folder on this machine

make_secret() {
  local file="secrets/$1"
  if [ -s "$file" ]; then
    echo "• $file already exists, keeping it"
  else
    openssl rand -hex 32 | tr -d '\n' > "$file"   # 64 random characters
    chmod 644 "$file"      # containers run as non-root users, so they need read access
    echo "✔ created $file"
  fi
}

make_secret db_root_password.txt   # MySQL root (admin) password
make_secret db_password.txt        # password of the app user 'chargeway'
make_secret jwt_secret.txt         # signs login tokens, shared by all 4 services
