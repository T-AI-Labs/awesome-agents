const [WIDTH, HEIGHT] = [480, 112]
const SPEED = 0.14
const TAIL = 160
const SCALE = WIDTH / 900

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

const draw = now => {
  // A narrow window crops the line on the left, so the light starts at the visible edge.
  const start = WIDTH - canvas.clientWidth / Math.max(canvas.clientWidth / WIDTH, canvas.clientHeight / HEIGHT)
  const head = start + ((now * SPEED) % (WIDTH - start + TAIL))
  const next = points.findIndex(([x]) => x > head)

  context.clearRect(0, 0, WIDTH, HEIGHT)
  context.fillStyle = getComputedStyle(canvas).color

  for (const [x, y] of points) {
    const glow = x > head ? 0 : Math.exp((x - head) / 70)

    dot(x, y, 0.95 + 0.5 * glow, 0.32 + 0.68 * glow)
  }

  if (next > 0) {
    const [[left, from], [right, to]] = [points[next - 1], points[next]]

    dot(head, from + ((to - from) * (head - left)) / (right - left), 2.6, 1)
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
