import { useLayoutEffect, useRef } from 'react'
import { coverScale } from './coverScale'

const SIZE = { width: 480, height: 270 }

// A scene at whole device pixels, so every drawn pixel is equally large
export function Scene({ src, clear = false }: { src: string; clear?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const fit = () => {
      const scale = coverScale(SIZE, { width: window.innerWidth, height: window.innerHeight }, window.devicePixelRatio)
      ref.current?.style.setProperty('background-size', `${SIZE.width * scale}px ${SIZE.height * scale}px`)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return <div ref={ref} className="screen-scene" data-clear={clear} style={{ backgroundImage: `url(${src})` }} aria-hidden />
}
