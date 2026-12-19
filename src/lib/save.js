// Hands a generated file to the viewer. Inside the Claude preview the page asks the
// platform's downloads capability; anywhere else it uses a normal download link.
export async function saveFile(filename, blob) {
  const host = typeof window !== 'undefined' ? window.claude : null
  if (host?.use) {
    let downloads = null
    try { downloads = await host.use('downloads') } catch { downloads = null }
    if (!downloads) return 'unavailable'
    try {
      await downloads.save({ filename, data: blob })
      return 'saved'
    } catch (e) {
      return e?.code === 'declined' ? 'declined' : 'unavailable'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'saved'
}
