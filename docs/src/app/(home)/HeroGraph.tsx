'use client'

import { useEffect, useRef } from 'react'
import styles from './HeroGraph.module.css'

const WIDTH = 2000
const HEIGHT = 600
const PLOT_TOP = 96
const PLOT_BOTTOM = 575
const FIRST_X = -60
const LAST_X = WIDTH - 70
const LOWEST_VALUE = 3.1
const HIGHEST_VALUE = 3.9

// Flat on the left, where the hero copy sits, with a rally on the right.
const values = [
  0.14, 0.12, 0.13, 0.17, 0.16, 0.11, 0.08, 0.09, 0.14, 0.13, 0.18, 0.2, 0.15,
  0.14, 0.1, 0.12, 0.11, 0.16, 0.21, 0.19, 0.2, 0.15, 0.13, 0.17, 0.16, 0.22,
  0.24, 0.2, 0.18, 0.19, 0.23, 0.21, 0.26, 0.25, 0.22, 0.28, 0.27, 0.34, 0.4,
  0.38, 0.39, 0.48, 0.55, 0.52, 0.57, 0.67, 0.64, 0.66, 0.76, 0.83, 0.8, 0.9,
]

type Point = readonly [x: number, y: number]

const points: Point[] = values.map((value, index) => [
  Math.round(FIRST_X + (index / (values.length - 1)) * (LAST_X - FIRST_X)),
  Math.round(PLOT_BOTTOM - value * (PLOT_BOTTOM - PLOT_TOP)),
])
const line = toCurvePath(points)

export function HeroGraph() {
  const stageRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<SVGPathElement>(null)
  const selectionRef = useRef<SVGGElement>(null)
  const labelRef = useRef<SVGTextElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const path = lineRef.current
    const selection = selectionRef.current
    const label = labelRef.current
    if (!stage || !path || !selection || !label) return

    const length = path.getTotalLength()
    const hideSelection = () => selection.removeAttribute('data-visible')

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return

      stage.style.setProperty(
        '--tilt-x',
        String((event.clientX / window.innerWidth) * 2 - 1),
      )
      stage.style.setProperty(
        '--tilt-y',
        String((event.clientY / window.innerHeight) * 2 - 1),
      )

      const box = stage.getBoundingClientRect()
      // The graph is scaled to cover the stage and anchored to its right edge.
      const scale = Math.max(box.width / WIDTH, box.height / HEIGHT)
      const x = WIDTH - (box.right - event.clientX) / scale
      const isOverLine =
        event.clientY > box.top &&
        event.clientY < box.bottom &&
        x >= FIRST_X &&
        x <= LAST_X
      if (!isOverLine) return hideSelection()

      const distance = findDistanceAtX(path, length, x)
      const drawnLength =
        (1 - parseFloat(getComputedStyle(path).strokeDashoffset)) * length
      if (distance > drawnLength) return hideSelection()

      const point = path.getPointAtLength(distance)
      const value =
        LOWEST_VALUE +
        ((PLOT_BOTTOM - point.y) / (PLOT_BOTTOM - PLOT_TOP)) *
          (HIGHEST_VALUE - LOWEST_VALUE)
      selection.setAttribute('transform', `translate(${point.x} ${point.y})`)
      label.textContent = value.toFixed(2)
      selection.setAttribute('data-visible', '')
    }

    const onPointerLeave = () => {
      hideSelection()
      stage.style.removeProperty('--tilt-x')
      stage.style.removeProperty('--tilt-y')
    }

    window.addEventListener('pointermove', onPointerMove)
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    // The line starts over on every loop, so the dot waits for the next move.
    path.addEventListener('animationiteration', hideSelection)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener(
        'pointerleave',
        onPointerLeave,
      )
      path.removeEventListener('animationiteration', hideSelection)
    }
  }, [])

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      aria-hidden="true"
    >
      <svg
        className={styles.graph}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMaxYMax slice"
      >
        <defs>
          <linearGradient
            id="hero-graph-fill"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop
              offset="0"
              stopColor="var(--graph-line)"
              stopOpacity="0.3"
            />
            <stop
              offset="1"
              stopColor="var(--graph-line)"
              stopOpacity="0"
            />
          </linearGradient>
          <linearGradient id="hero-graph-fade">
            <stop
              offset="0.93"
              stopColor="#fff"
            />
            <stop
              offset="1"
              stopColor="#000"
            />
          </linearGradient>
          <mask id="hero-graph-fill-mask">
            <rect
              x={FIRST_X}
              width={LAST_X - FIRST_X}
              height={HEIGHT}
              fill="url(#hero-graph-fade)"
            />
          </mask>
        </defs>
        <g className={styles.plot}>
          <path
            className={styles.fill}
            d={`${line}V${HEIGHT}H${FIRST_X}Z`}
            fill="url(#hero-graph-fill)"
            mask="url(#hero-graph-fill-mask)"
          />
          <path
            ref={lineRef}
            className={styles.line}
            d={line}
            pathLength={1}
          />
          <g
            ref={selectionRef}
            className={styles.selection}
          >
            <circle
              className={styles.selectionRing}
              r="26"
            />
            <circle
              className={styles.selectionDot}
              r="6"
            />
            <text
              ref={labelRef}
              className={styles.selectionLabel}
              y="-38"
            />
          </g>
          <g
            className={styles.head}
            style={{ offsetPath: `path('${line}')` }}
          >
            <circle
              className={styles.pulse}
              r="8"
            />
            <circle
              className={styles.headDot}
              r="8"
            />
          </g>
        </g>
      </svg>
    </div>
  )
}

/** A smooth curve through the points: Catmull-Rom segments written as cubic Béziers. */
function toCurvePath(curvePoints: Point[]) {
  return curvePoints
    .map(([x, y], index) => {
      if (index === 0) return `M${x} ${y}`

      const [previousX, previousY] = curvePoints[index - 1] ?? [x, y]
      const [beforeX, beforeY] = curvePoints[index - 2] ?? [
        previousX,
        previousY,
      ]
      const [nextX, nextY] = curvePoints[index + 1] ?? [x, y]
      return `C${round(previousX + (x - beforeX) / 6)} ${round(previousY + (y - beforeY) / 6)} ${round(x - (nextX - previousX) / 6)} ${round(y - (nextY - previousY) / 6)} ${x} ${y}`
    })
    .join('')
}

/** The line's x only grows along its length, so bisect the length to find x. */
function findDistanceAtX(path: SVGPathElement, length: number, x: number) {
  let low = 0
  let high = length
  for (let step = 0; step < 14; step++) {
    const middle = (low + high) / 2
    if (path.getPointAtLength(middle).x < x) low = middle
    else high = middle
  }
  return low
}

function round(value: number) {
  return Math.round(value * 10) / 10
}
