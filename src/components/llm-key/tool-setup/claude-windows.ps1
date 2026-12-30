& {
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$bin = "$HOME\.local\bin"
if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path "$bin\claude.exe")) {
  Write-Host "1/2 Claude Code를 설치하고 있어요. 1~2분 걸려요."
  powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex" | Out-Null
  if (-not (Test-Path "$bin\claude.exe")) { Write-Host "Claude Code를 설치하지 못했어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; return }
} else { Write-Host "1/2 Claude Code가 이미 설치되어 있어요." }
$up = [Environment]::GetEnvironmentVariable('Path', 'User')
if (";$up;" -notlike "*;$bin;*") { [Environment]::SetEnvironmentVariable('Path', "$bin;$up", 'User') }
if (";$env:Path;" -notlike "*;$bin;*") { $env:Path = "$bin;$env:Path" }
Write-Host "2/2 Pickle 키를 연결해요."
while ($true) {
  $k = (Read-Host "Pickle 키를 붙여 넣고 Enter").Trim()
  try { $ids = @((Invoke-RestMethod "__BASE__/v1/models" -Headers @{ Authorization = "Bearer $k" }).data.id); break }
  catch {
    if (-not $_.Exception.Response) { Write-Host "Pickle에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; return }
    Write-Host "키가 맞지 않아요. Pickle에서 키를 다시 복사해 붙여 넣어 주세요."
  }
}
$paid = $ids -contains '__HAIKU__'
$m = if ($paid) { '__HAIKU__' } else { '__FREE__' }
$e = [ordered]@{ ANTHROPIC_BASE_URL = '__BASE__'; ANTHROPIC_AUTH_TOKEN = $k; ANTHROPIC_MODEL = $m; ANTHROPIC_DEFAULT_HAIKU_MODEL = $m }
if (-not $paid) { $e['CLAUDE_CODE_MAX_CONTEXT_TOKENS'] = '65536'; $e['ENABLE_TOOL_SEARCH'] = 'false' }
$dir = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { "$HOME\.claude" }
$f = "$dir\settings.json"
New-Item -ItemType Directory -Force $dir | Out-Null
$s = $null
if (Test-Path $f) {
  if (-not (Test-Path "$f.before-pickle")) { Copy-Item $f "$f.before-pickle" }
  try { $s = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json -ErrorAction Stop } catch { Write-Host "$f 파일을 읽을 수 없어요. 내용을 확인해 주세요."; return }
}
if (-not $s) { $s = [pscustomobject]@{} }
if (-not $s.env) { $s | Add-Member -NotePropertyName env -NotePropertyValue ([pscustomobject]@{}) -Force }
foreach ($n in 'CLAUDE_CODE_MAX_CONTEXT_TOKENS', 'ENABLE_TOOL_SEARCH') { $s.env.PSObject.Properties.Remove($n) }
foreach ($n in $e.Keys) { $s.env | Add-Member -NotePropertyName $n -NotePropertyValue $e[$n] -Force }
[IO.File]::WriteAllText($f, ($s | ConvertTo-Json -Depth 20))
Write-Host ""
Write-Host "연결했어요. 기본 모델: $m"
Write-Host '확인하려면 아래 명령을 붙여 넣어 주세요:  claude -p "안녕하세요"'
}
