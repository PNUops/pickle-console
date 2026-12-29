bash <<'PICKLE'
if ! command -v claude > /dev/null && [ ! -x ~/.local/bin/claude ]; then
  echo "1/2 Claude Code를 설치하고 있어요. 1~2분 걸려요."
  curl -fsSL https://claude.ai/install.sh | bash > /dev/null
  command -v claude > /dev/null || [ -x ~/.local/bin/claude ] || { echo "Claude Code를 설치하지 못했어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; exit 1; }
else echo "1/2 Claude Code가 이미 설치되어 있어요."; fi
grep -q '.local/bin' ~/.zshrc 2>/dev/null || echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
echo "2/2 Pickle 키를 연결해요."
while true; do
  printf "Pickle 키를 붙여 넣고 Enter: "; read -r k < /dev/tty || exit 1; k=$(printf %s "$k" | tr -d '[:space:]')
  ids=$(curl -fsS -H "Authorization: Bearer $k" __BASE__/v1/models 2>/dev/null) && break
  [ $? -eq 22 ] || { echo "Pickle에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; exit 1; }
  echo "키가 맞지 않아요. Pickle에서 키를 다시 복사해 붙여 넣어 주세요."
done
d=${CLAUDE_CONFIG_DIR:-$HOME/.claude}; f="$d/settings.json"; mkdir -p "$d"
[ -s "$f" ] && [ ! -e "$f.before-pickle" ] && cp "$f" "$f.before-pickle"
touch "$f"
# plutil cannot read an empty JSON object, so an empty file starts with one entry.
case "$(tr -d '[:space:]' < "$f")" in ''|'{}') echo '{"env":{"ANTHROPIC_MODEL":""}}' > "$f";; esac
chmod 600 "$f"
plutil -extract env json -o /dev/null "$f" 2>/dev/null || plutil -replace env -json '{}' "$f" || { echo "$f 파일을 읽을 수 없어요. 내용을 확인해 주세요."; exit 1; }
put() { plutil -replace "env.$1" -string "$2" "$f"; }
del() { plutil -remove "env.$1" "$f" > /dev/null 2>&1; }
if printf %s "$ids" | grep -q '"__HAIKU__"'; then
  m="__HAIKU__"; del CLAUDE_CODE_MAX_CONTEXT_TOKENS; del ENABLE_TOOL_SEARCH
else
  m="__FREE__"; put CLAUDE_CODE_MAX_CONTEXT_TOKENS 65536; put ENABLE_TOOL_SEARCH false
fi
put ANTHROPIC_BASE_URL "__BASE__"; put ANTHROPIC_AUTH_TOKEN "$k"
put ANTHROPIC_MODEL "$m"; put ANTHROPIC_DEFAULT_HAIKU_MODEL "$m"
echo; echo "연결했어요. 기본 모델: $m"
echo '터미널을 닫았다 다시 연 뒤 확인해 주세요:  claude -p "안녕하세요"'
PICKLE
