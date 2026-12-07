/**
 * 개인키를 파일로 저장한다.
 *
 * 서버는 개인키를 JSON으로 돌려주고 파일 조립은 클라이언트가 한다. 응답을
 * octet-stream 첨부로 바꾸면 타입 클라이언트와 problem+json 오류 처리가
 * 이 경로만 예외로 다뤄야 하므로, 평범한 JSON 응답을 유지하고 저장만
 * 여기서 처리한다.
 */
export function savePem(privateKey: string, fileName: string): void {
  saveBlob(new Blob([privateKey], { type: 'application/octet-stream' }), fileName)
}

/** Saves a blob the page already holds, e.g. a CSV read through the API client. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // Revoking in the same tick is a known way to lose the download: some
  // browsers have not started reading the blob when the click returns, and the
  // failure is silent — an empty file, or nothing at all, under a success
  // message. The URL is dropped a moment later instead.
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

/** Long enough for the browser to have started the download, short enough not to matter. */
const REVOKE_DELAY_MS = 10_000
