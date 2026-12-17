(() => {
  const key = 'daily-reports:theme'
  const root = document.documentElement
  const media = matchMedia('(prefers-color-scheme: dark)')
  let preference = 'system'
  const apply = value => {
    preference = ['light','dark'].includes(value) ? value : 'system'
    root.dataset.theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference
    document.querySelectorAll('[data-mode]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === preference)))
  }
  const load = () => {
    try { apply(localStorage.getItem(key)) } catch { apply(preference) }
  }
  load()
  media.addEventListener('change', () => apply(preference))
  addEventListener('storage', e => { if (e.key === key || !e.key) load() })
  addEventListener('pageshow', load)
  document.addEventListener('DOMContentLoaded', () => {
    apply(preference)
    document.querySelectorAll('[data-mode]').forEach(b => {
      b.onclick = () => {
        apply(b.dataset.mode)
        try { localStorage.setItem(key, preference) } catch {}
      }
    })
  })
})()
