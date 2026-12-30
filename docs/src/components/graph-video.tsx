'use client'

import { useEffect, useRef } from 'react'

type GraphVideoProps = {
  src: string
  /** Describes what the video shows, for screen readers. */
  label: string
  width: number
  height: number
}

/** A looping recording of the graph. A click plays or pauses it, and it starts paused with reduced motion. */
export function GraphVideo({ src, label, width, height }: GraphVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      videoRef.current?.pause()
  }, [])

  const togglePlayback = () => {
    const video = videoRef.current
    if (!video) return
    if (!video.paused) return video.pause()
    video.play().catch((error: unknown) => {
      console.error(`Could not play ${src}`, error)
    })
  }

  return (
    <button
      type="button"
      className="my-6 block w-full max-w-xl cursor-pointer"
      aria-label={`${label}. Play or pause the video.`}
      onClick={togglePlayback}
    >
      <video
        ref={videoRef}
        src={src}
        width={width}
        height={height}
        className="m-0 h-auto w-full rounded-lg"
        autoPlay
        loop
        muted
        playsInline
      />
    </button>
  )
}
