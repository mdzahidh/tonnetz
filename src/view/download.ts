/** a file handed to the browser, which saves it where downloads go */
export function download(name: string, type: string, body: string | Uint8Array) {
  const url = URL.createObjectURL(new Blob([body as BlobPart], { type })), a = document.createElement('a');
  a.href = url; a.download = name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);      // (Safari reads it after the click)
}
