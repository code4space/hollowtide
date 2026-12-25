import type { Balances, Resource } from '@hollowtide/contracts'
import { resourceIcon } from '../../lib/art'
import { prefersReducedMotion } from '../../lib/motion'

const SIZE = 24
const APIECE = 3

// Marked on the pouch that catches them
export const PURSE_MARK = 'data-purse'

function coin(resource: Resource, x: number, y: number) {
  const image = document.createElement('img')
  image.src = resourceIcon(resource)
  image.className = 'log-coin'
  image.alt = ''
  image.style.left = `${x - SIZE / 2}px`
  image.style.top = `${y - SIZE / 2}px`
  document.body.append(image)
  return image
}

export async function flyToPurse(balances: Partial<Balances>, from?: DOMRect) {
  const purse = document.querySelector(`[${PURSE_MARK}]`)
  if (!from || !purse?.animate || prefersReducedMotion()) return
  const to = purse.getBoundingClientRect()
  const [startX, startY] = [from.left + from.width / 2, from.top + from.height / 2]
  const [dx, dy] = [to.left + to.width / 2 - startX, to.top + to.height / 2 - startY]
  const coins = (Object.entries(balances) as [Resource, number][]).flatMap(([resource, amount]) => Array.from({ length: Math.min(amount, APIECE) }, () => resource))
  await Promise.all(coins.map(async (resource, i) => {
    const image = coin(resource, startX, startY)
    const [side, lift] = [((i * 37) % 70) - 35, -50 - ((i * 23) % 40)]
    await image.animate([
      { transform: 'translate(0, 0)', opacity: 0 },
      { transform: `translate(${side}px, ${lift}px)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { transform: `translate(${dx}px, ${dy}px)`, opacity: 1 },
    ], { duration: 720, delay: i * 45, fill: 'both', easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' }).finished.catch(() => undefined)
    image.remove()
  }))
  purse.animate([{ transform: 'none' }, { transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 180, easing: 'steps(2)' })
}
