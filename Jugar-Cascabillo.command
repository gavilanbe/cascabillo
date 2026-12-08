#!/bin/zsh
# Arranca el servidor local de Cascabillo (si no está ya) y abre el juego.
cd "$(dirname "$0")"
PORT=4477
if ! lsof -ti tcp:$PORT >/dev/null 2>&1; then
  nohup node tools/serve.mjs >/tmp/cascabillo-serve.log 2>&1 &
  sleep 0.6
fi
open "http://127.0.0.1:$PORT/"
