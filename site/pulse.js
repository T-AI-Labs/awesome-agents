const [WIDTH, HEIGHT] = [480, 112]
const SPEED = 0.17
const PAUSE = 220
const TAIL = 150
const STEP = 5.5
const SCALE = WIDTH / 900
const STAR = new Path2D('M0 -1Q.064 -.064 1 0Q.064 .064 0 1Q-.064 .064 -1 0Q-.064 -.064 0 -1Z')

const drawing = await fetch('pulse-line.svg').then(response => response.text())
const points = Array.from(drawing.matchAll(/M([\d.]+) ([\d.]+)h0/g), ([, x, y]) => [x * SCALE, y * SCALE])

const canvas = document.createElement('canvas')
const context = canvas.getContext('2d')
const density = Math.max(2, devicePixelRatio)

canvas.className = 'pulse'
canvas.ariaHidden = 'true'
canvas.width = WIDTH * density
canvas.height = HEIGHT * density
context.scale(density, density)

const dot = (x, y, radius, alpha) => {
  context.globalAlpha = alpha
  context.beginPath()
  context.arc(x, y, radius, 0, 2 * Math.PI)
  context.fill()
}

const star = (x, y, radius, alpha) => {
  context.save()
  context.globalAlpha = alpha
  context.translate(x, y)
  context.scale(radius, radius)
  context.fill(STAR)
  context.restore()
}

const random = seed => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453

  return value - Math.floor(value)
}

const heightAt = x => {
  const next = points.findIndex(([at]) => at > x)

  if (next < 1) return points.at(next)[1]

  const [[left, from], [right, to]] = [points[next - 1], points[next]]

  return from + ((to - from) * (x - left)) / (right - left)
}

const draw = now => {
  // A narrow window crops the line on the left, so the star starts at the visible edge.
  const start = WIDTH - canvas.clientWidth / Math.max(canvas.clientWidth / WIDTH, canvas.clientHeight / HEIGHT)
  const head = start + ((now * SPEED) % (WIDTH - start + PAUSE))

  context.clearRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = getComputedStyle(canvas).color

  for (const [x, y] of points) dot(x, y, 0.95, 0.32)

  for (let behind = 6; behind < TAIL; behind += STEP) {
    const x = head - behind

    if (x < start || x > WIDTH) continue

    const seed = Math.round(x / STEP)
    const life = 1 - behind / TAIL
    const spread = 9 * (1 - life)
    const twinkle = 0.75 + 0.25 * Math.sin(now / 90 + seed)

    star(
      x + (random(seed) - 0.5) * spread,
      heightAt(x) + (random(seed + 70) - 0.5) * spread * 1.6,
      1.2 + 3.6 * life * (0.6 + 0.4 * random(seed + 30)),
      life ** 1.2 * twinkle
    )
  }

  if (head < WIDTH) {
    const y = heightAt(head)

    dot(head, y, 12.75, 0.1)
    dot(head, y, 7.65, 0.14)
    star(head, y, 8.5, 1)
  }
}

let request = 0

const frame = now => {
  draw(now)
  request = requestAnimationFrame(frame)
}

document.body.append(canvas)

new IntersectionObserver(entries => {
  cancelAnimationFrame(request)
  if (entries.at(-1).isIntersecting) request = requestAnimationFrame(frame)
}).observe(canvas)
