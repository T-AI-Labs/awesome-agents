const [panel, scrim, opener, closer] = ['facets', 'facets-scrim', 'facets-open', 'facets-close'].map(id => document.getElementById(id))

const show = open => {
  panel.classList.toggle('is-open', open)
  scrim.hidden = !open
  opener.setAttribute('aria-expanded', String(open))
  requestAnimationFrame(() => scrim.classList.toggle('is-in', open))
  ;(open ? closer : opener).focus({ preventScroll: true })
}

opener.addEventListener('click', () => show(true))
for (const control of [closer, scrim]) control.addEventListener('click', () => show(false))

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && panel.classList.contains('is-open')) show(false)
})
