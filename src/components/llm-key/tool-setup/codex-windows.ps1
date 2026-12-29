& {
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
if (-not (Get-Command codex -ErrorAction SilentlyContinue)) {
  if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { Write-Host "Codex를 설치하려면 Node.js가 필요해요. https://nodejs.org 에서 LTS를 설치하고 터미널을 새로 연 뒤 다시 붙여 넣어 주세요."; return }
  Write-Host "1/2 Codex를 설치하고 있어요. 1~2분 걸려요."
  npm install -g @openai/codex | Out-Null
  if (-not (Get-Command codex -ErrorAction SilentlyContinue)) { Write-Host "Codex를 설치하지 못했어요. 터미널을 새로 연 뒤 다시 붙여 넣어 주세요."; return }
} else { Write-Host "1/2 Codex가 이미 설치되어 있어요." }
Write-Host "2/2 Pickle 키를 연결해요."
while ($true) {
  $k = (Read-Host "Pickle 키를 붙여 넣고 Enter").Trim()
  try { $ids = @((Invoke-RestMethod "__BASE__/v1/models" -Headers @{ Authorization = "Bearer $k" }).data.id); break }
  catch {
    if (-not $_.Exception.Response) { Write-Host "Pickle에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 붙여 넣어 주세요."; return }
    Write-Host "키가 맞지 않아요. Pickle에서 키를 다시 복사해 붙여 넣어 주세요."
  }
}
$m = if ($ids -contains '__GPT__') { '__GPT__' } else { $ids | Where-Object { $_ -like 'openai/gpt-*' -and $_ -notmatch 'image|audio|tts|transcribe|realtime' } | Select-Object -First 1 }
if (-not $m) { Write-Host "이 키에는 Codex에서 쓸 유료 GPT 모델이 없어요. 금액 한도가 있는 키가 필요해요."; return }
[Environment]::SetEnvironmentVariable('PICKLE_API_KEY', $k, 'User')
$env:PICKLE_API_KEY = $k
$dir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { "$HOME\.codex" }
$f = "$dir\config.toml"
New-Item -ItemType Directory -Force $dir | Out-Null
$old = @()
if (Test-Path $f) {
  if (-not (Test-Path "$f.before-pickle")) { Copy-Item $f "$f.before-pickle" }
  $old = @(Get-Content $f -Encoding UTF8)
}
$keep = @(); $top = $true; $skip = $false
foreach ($l in $old) {
  if ($l -match '^\s*\[') { $top = $false; $skip = $l -match '^\s*\[model_providers\.pickle\]' }
  if ($skip) { continue }
  if ($top -and $l -match '^\s*(model|model_provider|web_search)\s*=') { continue }
  $keep += $l
}
$head = @("model = `"$m`"", 'model_provider = "pickle"', 'web_search = "disabled"')
$tail = @('', '[model_providers.pickle]', 'name = "Pickle"', 'base_url = "__BASE__/v1"', 'env_key = "PICKLE_API_KEY"', 'requires_openai_auth = false', 'wire_api = "responses"')
[IO.File]::WriteAllText($f, (($head + $keep + $tail) -join "`n") + "`n")
Write-Host ""
Write-Host "연결했어요. 기본 모델: $m"
Write-Host '확인하려면 아래 명령을 붙여 넣어 주세요:  codex exec --skip-git-repo-check "안녕하세요"'
}
