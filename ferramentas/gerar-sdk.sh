#!/bin/sh
# Empacota o SDK oficial da Anthropic em um arquivo só para o navegador. Uso: sh ferramentas/gerar-sdk.sh [versão]
set -e
V=${1:-1.21.0}; R=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); cd "$T"
npm init -y >/dev/null; npm i "@anthropic-ai/sdk@$V" esbuild --silent
echo 'export { default } from "@anthropic-ai/sdk";' > e.js
npx esbuild e.js --bundle --format=esm --platform=browser --minify --target=safari16 --legal-comments=none --outfile=s.js
{ echo "/* @anthropic-ai/sdk $V, licença Apache-2.0: https://github.com/anthropics/anthropic-sdk-typescript. Gerado por ferramentas/gerar-sdk.sh */"; cat s.js; } > "$R/app/vendor/anthropic.js"
