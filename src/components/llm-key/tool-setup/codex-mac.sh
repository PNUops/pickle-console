bash <<'PICKLE'
if ! command -v codex > /dev/null; then
  command -v npm > /dev/null || { echo "Codex를 설치하려면 Node.js가 필요해요. https://nodejs.org 에서 LTS를 설치하고 터미널을 새로 연 뒤 다시 붙여 넣어 주세요."; exit 1; }
  echo "1/2 Codex를 설치하고 있어요. 1~2분 걸려요."
  npm install -g @openai/codex > /dev/null 2>&1
  command -v codex > /dev/null || { echo "Codex를 설치하지 못했어요. 터미널에서 sudo npm install -g @openai/codex 를 실행한 뒤 다시 붙여 넣어 주세요."; exit 1; }
else echo "1/2 Codex가 이미 설치되어 있어요."; fi
echo "2/2 Pickle 키를 연결해요."
while true; do
  printf "Pickle 키를 붙여 넣고 Enter: "; read -r k < /dev/tty || exit 1; k=$(printf %s "$k" | tr -d '[:space:]')
  body=$(curl -fsS -H "Authorization: Bearer $k" __BASE__/v1/models 2>/dev/null) && break
  [ $? -eq 22 ] || { echo "Pickle에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; exit 1; }
  echo "키가 맞지 않아요. Pickle에서 키를 다시 복사해 붙여 넣어 주세요."
done
ids=$(printf %s "$body" | grep -oE '"id": *"[^"]*"' | cut -d'"' -f4)
if printf '%s\n' "$ids" | grep -qx '__GPT__'; then m='__GPT__'
else m=$(printf '%s\n' "$ids" | grep '^openai/gpt-' | grep -vE 'image|audio|tts|transcribe|realtime' | head -1); fi
[ -n "$m" ] || { echo "이 키에는 Codex에서 쓸 유료 GPT 모델이 없어요. 금액 한도가 있는 키가 필요해요."; exit 1; }
rc=~/.zshrc; touch "$rc"
rest=$(grep -v '^export PICKLE_API_KEY=' "$rc"); printf '%s\nexport PICKLE_API_KEY="%s"\n' "$rest" "$k" > "$rc"
d=${CODEX_HOME:-$HOME/.codex}; f="$d/config.toml"; mkdir -p "$d"
[ -s "$f" ] && [ ! -e "$f.before-pickle" ] && cp "$f" "$f.before-pickle"
touch "$f"
new=$(awk -v m="$m" '
  BEGIN { top = 1; print "model = \"" m "\"\nmodel_provider = \"pickle\"\nweb_search = \"disabled\"" }
  /^[[:space:]]*\[/ { top = 0; skip = ($0 ~ /^[[:space:]]*\[model_providers\.pickle\]/) }
  skip || (top && /^[[:space:]]*(model|model_provider|web_search)[[:space:]]*=/) { next }
  { print }' "$f")
cat > "$f" <<EOF
$new

[model_providers.pickle]
name = "Pickle"
base_url = "__BASE__/v1"
env_key = "PICKLE_API_KEY"
requires_openai_auth = false
wire_api = "responses"
EOF
echo; echo "연결했어요. 기본 모델: $m"
echo '터미널을 닫았다 다시 연 뒤 확인해 주세요:  codex exec --skip-git-repo-check "안녕하세요"'
PICKLE
