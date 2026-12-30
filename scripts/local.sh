#!/usr/bin/env bash
set -euo pipefail
docker network inspect shiftsnap-private >/dev/null 2>&1 || docker network create --driver bridge --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 shiftsnap-private
supabase start --network-id shiftsnap-private --exclude analytics --exclude edge-runtime --exclude functions --exclude imgproxy --exclude inbucket --exclude meta --exclude realtime --exclude storage --exclude studio --exclude vector

client_key="$(supabase status -o env | awk -F= '/^ANON_KEY=/{print $2}')"
test -n "$client_key"
# Preserve unrelated environment settings on repeated starts.
tmp_env="$(mktemp .env.local.XXXXXX)"
if [ -f .env.local ]; then sed '/^EXPO_PUBLIC_LOCAL_KEY=/d' .env.local > "$tmp_env"; fi
printf '\nEXPO_PUBLIC_LOCAL_KEY=%s\n' "$client_key" >> "$tmp_env"
mv "$tmp_env" .env.local
