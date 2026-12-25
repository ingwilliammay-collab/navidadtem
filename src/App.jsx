import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, OrbitControls, Sparkles, Stars, Text } from '@react-three/drei'
import * as THREE from 'three'

const MESSAGE = `Monse, eres una chica muy bonita, inteligente, con metas y trabajadora, en este dia te quiero desear una feliz navidad y que Dios te acompañe en este camino que se llama vida, larga vida a tus padres. Y no dejes de sonreir nunca con esa hermosa sonrisa que tienes, y tu lindo pelo`

// YouTube IFrame API loader (for optional BTS music)
let ytApiPromise
function loadYouTubeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        if (prev) prev()
        resolve(window.YT)
      }
      const existing = document.querySelector('script[data-yt-iframe-api="true"]')
      if (existing) return
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      s.dataset.ytIframeApi = 'true'
      s.onerror = () => reject(new Error('No se pudo cargar YouTube IFrame API'))
      document.head.appendChild(s)
      setTimeout(() => {
        if (!(window.YT && window.YT.Player)) reject(new Error('YouTube API timeout'))
      }, 8000)
    })
  }
  return ytApiPromise
}

function Snow({ count = 700 }) {
  const points = useRef()
  const { positions, speeds, drift } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const drift = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      positions[i3] = (Math.random() - 0.5) * 28
      positions[i3 + 1] = Math.random() * 20 - 4
      positions[i3 + 2] = (Math.random() - 0.5) * 28
      speeds[i] = 0.35 + Math.random() * 0.9
      drift[i] = Math.random() * Math.PI * 2
    }
    return { positions, speeds, drift }
  }, [count])

  useFrame((state, delta) => {
    const arr = points.current.geometry.attributes.position.array
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      arr[i3 + 1] -= speeds[i] * delta
      arr[i3] += Math.sin(t * 0.25 + drift[i]) * delta * 0.18
      arr[i3 + 2] += Math.cos(t * 0.2 + drift[i]) * delta * 0.12
      if (arr[i3 + 1] < -4) {
        arr[i3 + 1] = 15 + Math.random() * 5
        arr[i3] = (Math.random() - 0.5) * 28
        arr[i3 + 2] = (Math.random() - 0.5) * 28
      }
    }
    points.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#fff7fb" size={0.075} sizeAttenuation transparent opacity={0.92} depthWrite={false} />
    </points>
  )
}

function TreeLayer({ position, scale, color }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <coneGeometry args={[1.6 * scale, 1.85 * scale, 72]} />
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.06} emissive="#1a3a2a" emissiveIntensity={0.12} />
    </mesh>
  )
}

function Ornament({ position, color, emissive, size = 0.12 }) {
  const ref = useRef()
  const offset = useMemo(() => Math.random() * Math.PI * 2, [])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    ref.current.material.emissiveIntensity = 0.75 + Math.sin(t * 2.1 + offset) * 0.35
    ref.current.scale.setScalar(1 + Math.sin(t * 1.6 + offset) * 0.04)
  })
  return (
    <mesh ref={ref} position={position} castShadow>
      <sphereGeometry args={[size, 32, 32]} />
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={1} roughness={0.15} metalness={0.75} />
    </mesh>
  )
}

function Garland({ radius, y, count, color, phase = 0 }) {
  const items = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + phase
      return [Math.cos(a) * radius, y + Math.sin(a * 3) * 0.05, Math.sin(a) * radius]
    })
  }, [radius, y, count, phase])
  return (
    <group>
      {items.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.042, 14, 14]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.35} roughness={0.2} metalness={0.35} />
        </mesh>
      ))}
    </group>
  )
}

function StarTop() {
  const ref = useRef()
  const halo = useRef()
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    const outer = 0.44
    const inner = 0.19
    const points = 5
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    }
    s.closePath()
    return s
  }, [])

  const geom = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
    g.center()
    return g
  }, [shape])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.9
    ref.current.rotation.z = Math.sin(t * 1.6) * 0.08
    const s = 1 + Math.sin(t * 2.4) * 0.05
    ref.current.scale.setScalar(s)
    if (halo.current) {
      halo.current.rotation.z = -t * 0.4
      halo.current.material.opacity = 0.35 + (Math.sin(t * 2) + 1) * 0.15
    }
  })

  return (
    <group position={[0, 3.6, 0]}>
      <mesh ref={ref} geometry={geom} castShadow>
        <meshStandardMaterial color="#ffd86b" emissive="#ffcc4d" emissiveIntensity={1.7} roughness={0.2} metalness={0.85} />
      </mesh>
      <mesh ref={halo} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.72, 64]} />
        <meshBasicMaterial color="#ffe8a8" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color="#ffd86b" intensity={10} distance={9} decay={2} />
    </group>
  )
}

function ChristmasTree() {
  const group = useRef()
  useFrame((state) => {
    const t = state.clock.elapsedTime
    group.current.rotation.y = Math.sin(t * 0.35) * 0.18
    group.current.position.y = -1.2 + Math.sin(t * 0.8) * 0.03
  })

  const ornaments = useMemo(() => {
    const palette = [
      ['#ff7eb8', '#ff4fa3'],
      ['#ffd166', '#ffb703'],
      ['#f7a8c4', '#ff6fae'],
      ['#ffffff', '#ffd6e8'],
      ['#c59dff', '#a66bff'],
      ['#ff9ecf', '#ff5fa2'],
    ]
    const items = []
    const layers = [
      { y: 0.4, r: 1.15, n: 10 },
      { y: 1.1, r: 0.9, n: 9 },
      { y: 1.8, r: 0.68, n: 8 },
      { y: 2.45, r: 0.45, n: 6 },
    ]
    layers.forEach((layer, li) => {
      for (let i = 0; i < layer.n; i++) {
        const a = (i / layer.n) * Math.PI * 2 + li * 0.4
        const [color, emissive] = palette[(i + li * 2) % palette.length]
        items.push({
          position: [Math.cos(a) * layer.r, layer.y, Math.sin(a) * layer.r],
          color,
          emissive,
          size: 0.1 + (i % 3) * 0.015,
          key: `${li}-${i}`,
        })
      }
    })
    return items
  }, [])

  return (
    <group ref={group} position={[0, -1.2, 0]}>
      <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.36, 0.9, 24]} />
        <meshStandardMaterial color="#7a4a2e" roughness={0.92} metalness={0.05} />
      </mesh>
      <TreeLayer position={[0, 0.55, 0]} scale={1.15} color="#2f7a5a" />
      <TreeLayer position={[0, 1.25, 0]} scale={0.95} color="#2f8a63" />
      <TreeLayer position={[0, 1.9, 0]} scale={0.75} color="#3a9a70" />
      <TreeLayer position={[0, 2.5, 0]} scale={0.55} color="#46aa7d" />

      <Garland radius={1.25} y={0.55} count={44} color="#ffd9ec" phase={0} />
      <Garland radius={0.95} y={1.25} count={36} color="#ffe7a3" phase={0.5} />
      <Garland radius={0.7} y={1.9} count={28} color="#ffd1ea" phase={1} />

      {ornaments.map((o) => (
        <Ornament key={o.key} position={o.position} color={o.color} emissive={o.emissive} size={o.size} />
      ))}

      <StarTop />
    </group>
  )
}

function Gift({ position, color, ribbon, scale = 1 }) {
  const ref = useRef()
  const offset = useMemo(() => Math.random() * Math.PI * 2, [])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    ref.current.position.y = position[1] + Math.sin(t * 1.2 + offset) * 0.05
    ref.current.rotation.y = Math.sin(t * 0.6 + offset) * 0.18
  })
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.55, 0.7]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.74, 0.12, 0.16]} />
        <meshStandardMaterial color={ribbon} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.16, 0.12, 0.74]} />
        <meshStandardMaterial color={ribbon} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[0.74, 0.08, 0.74]} />
        <meshStandardMaterial color={ribbon} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0.12, 0.42, 0]} rotation={[0, 0, 0.5]} castShadow>
        <torusGeometry args={[0.12, 0.045, 16, 32, Math.PI * 1.6]} />
        <meshStandardMaterial color={ribbon} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[-0.12, 0.42, 0]} rotation={[0, Math.PI, -0.5]} castShadow>
        <torusGeometry args={[0.12, 0.045, 16, 32, Math.PI * 1.6]} />
        <meshStandardMaterial color={ribbon} roughness={0.25} metalness={0.4} />
      </mesh>
    </group>
  )
}

function Ground() {
  const ring1 = useRef()
  const ring2 = useRef()
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ring1.current) ring1.current.material.opacity = 0.35 + (Math.sin(t * 1.2) + 1) * 0.12
    if (ring2.current) ring2.current.material.opacity = 0.2 + (Math.sin(t * 1.2 + 1) + 1) * 0.1
  })
  return (
    <group position={[0, -1.75, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7.8, 90]} />
        <meshStandardMaterial color="#f7eaf2" roughness={0.95} metalness={0.02} />
      </mesh>
      <mesh ref={ring1} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.2, 2.38, 100]} />
        <meshBasicMaterial color="#f6c1d9" transparent opacity={0.55} />
      </mesh>
      <mesh ref={ring2} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[3.6, 3.72, 110]} />
        <meshBasicMaterial color="#ffdca8" transparent opacity={0.35} />
      </mesh>
    </group>
  )
}

function FloatingName() {
  return (
    <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.8}>
      <Text
        position={[0, 3.3, 1.85]}
        fontSize={0.56}
        color="#fff5fa"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.016}
        outlineColor="#d46aa0"
      >
        Para Monse
      </Text>
    </Float>
  )
}

function CameraRig() {
  useFrame((state) => {
    const t = state.clock.elapsedTime
    // Subtle cinematic drift; OrbitControls still allows gentle user movement
    const baseX = Math.sin(t * 0.18) * 0.35
    const baseY = 2.25 + Math.sin(t * 0.35) * 0.12
    const baseZ = 8.2 + Math.cos(t * 0.16) * 0.2
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, baseX + (state.pointer.x * 0.35), 0.02)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, baseY + (state.pointer.y * 0.15), 0.02)
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, baseZ, 0.01)
    state.camera.lookAt(0, 0.75, 0)
  })
  return null
}

function Scene() {
  return (
    <>
      <color attach="background" args={['#1a1020']} />
      <fog attach="fog" args={['#1a1020', 10, 30]} />

      <ambientLight intensity={0.58} color="#ffdff0" />
      <directionalLight
        position={[6, 10, 6]}
        intensity={1.25}
        color="#fff2d6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-5, 4, -4]} intensity={10} color="#ff8ec7" distance={18} />
      <pointLight position={[5, 2, 4]} intensity={8} color="#ffd28a" distance={16} />
      <pointLight position={[0, 1.5, 4]} intensity={6} color="#ffb3d9" distance={12} />

      <Stars radius={45} depth={22} count={1400} factor={3} saturation={0.2} fade speed={0.7} />
      <Snow count={750} />
      <Sparkles count={120} scale={[11, 8, 11]} size={3.2} speed={0.35} opacity={0.75} color="#ffd6ea" position={[0, 2, 0]} />

      <group position={[0, -0.1, 0]}>
        <ChristmasTree />
        <Ground />
        <FloatingName />

        <Gift position={[-1.6, -1.45, 1.2]} color="#f4a7c1" ribbon="#fff0a8" scale={1} />
        <Gift position={[1.7, -1.5, 1.1]} color="#d8b4ff" ribbon="#ffe08a" scale={0.9} />
        <Gift position={[0.4, -1.55, 2.1]} color="#ffbfd6" ribbon="#f7f2ff" scale={0.7} />
        <Gift position={[-2.3, -1.55, -0.2]} color="#ffd6a5" ribbon="#ff8fc0" scale={0.75} />
        <Gift position={[2.4, -1.55, -0.7]} color="#ffc2dd" ribbon="#fff3a8" scale={0.65} />
      </group>

      <Float speed={1.2} floatIntensity={0.9} rotationIntensity={0.2}>
        <mesh position={[-3.2, 1.8, -1.5]}>
          <sphereGeometry args={[0.18, 24, 24]} />
          <meshStandardMaterial color="#ff9fcb" emissive="#ff6fb1" emissiveIntensity={1.3} />
        </mesh>
      </Float>
      <Float speed={1.6} floatIntensity={1} rotationIntensity={0.2}>
        <mesh position={[3.4, 2.2, -1]}>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshStandardMaterial color="#ffe29a" emissive="#ffd36a" emissiveIntensity={1.1} />
        </mesh>
      </Float>
      <Float speed={1.4} floatIntensity={0.9} rotationIntensity={0.2}>
        <mesh position={[3.0, 0.8, 2.2]}>
          <sphereGeometry args={[0.12, 24, 24]} />
          <meshStandardMaterial color="#f4b4ff" emissive="#d98cff" emissiveIntensity={1.2} />
        </mesh>
      </Float>

      <CameraRig />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 2.7}
        maxPolarAngle={Math.PI / 2.05}
        minAzimuthAngle={-0.75}
        maxAzimuthAngle={0.75}
        autoRotate
        autoRotateSpeed={0.45}
        target={[0, 0.75, 0]}
      />
    </>
  )
}

function Snowfall2D() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 10,
        duration: 8 + Math.random() * 12,
        size: 6 + Math.random() * 12,
        opacity: 0.2 + Math.random() * 0.55,
        drift: (Math.random() - 0.5) * 40,
      })),
    [],
  )
  return (
    <div className="snow-2d" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          style={{
            left: `${f.left}%`,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
            fontSize: `${f.size}px`,
            opacity: f.opacity,
            ['--drift']: `${f.drift}px`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  )
}

export default function App() {
  const [open, setOpen] = useState(true)
  const [showPlayer, setShowPlayer] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [musicError, setMusicError] = useState('')
  const [musicLoading, setMusicLoading] = useState(false)
  const playerRef = useRef(null)
  const playerHostRef = useRef(null)

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy?.()
      } catch {
        // ignore
      }
    }
  }, [])

  const ensurePlayer = async () => {
    if (playerRef.current) return playerRef.current
    setMusicLoading(true)
    setMusicError('')
    try {
      const YT = await loadYouTubeApi()
      await new Promise((resolve, reject) => {
        if (!playerHostRef.current) {
          reject(new Error('No se encontró el contenedor del reproductor'))
          return
        }
        playerRef.current = new YT.Player(playerHostRef.current, {
          videoId: 'xEeFrLSkMm8', // BTS - Spring Day (official MV)
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            color: 'white',
          },
          events: {
            onReady: () => {
              setPlayerReady(true)
              resolve()
            },
            onStateChange: (e) => {
              // 1 = playing, 2 = paused
              if (e.data === 1) setIsPlaying(true)
              if (e.data === 2 || e.data === 0) setIsPlaying(false)
            },
            onError: () => {
              setMusicError('No se pudo reproducir el video aquí. Puedes abrirlo en YouTube.')
            },
          },
        })
      })
      return playerRef.current
    } catch (err) {
      setMusicError('No se pudo cargar el reproductor de YouTube. Revisa tu conexión.')
      throw err
    } finally {
      setMusicLoading(false)
    }
  }

  const toggleMusic = async () => {
    try {
      setShowPlayer(true)
      const player = await ensurePlayer()
      if (!player) return
      const state = player.getPlayerState?.()
      // YT.PlayerState.PLAYING === 1
      if (state === 1) {
        player.pauseVideo()
      } else {
        player.playVideo()
      }
    } catch {
      // error state already handled
    }
  }

  return (
    <div className="app">
      <div className="scene-wrap">
        <Canvas shadows dpr={[1, 1.8]} camera={{ position: [0, 2.2, 8.2], fov: 45 }} gl={{ antialias: true, alpha: false }}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
        <div className="scene-vignette" />
      </div>

      <Snowfall2D />

      <header className="topbar">
        <div className="brand">
          <span className="brand-spark">✦</span>
          <span>Un detalle para ti</span>
        </div>
        <div className="topbar-actions">
          <div className="date-pill">Navidad ✨</div>
          <button className={`music-btn ${isPlaying ? 'playing' : ''}`} onClick={toggleMusic} aria-pressed={isPlaying}>
            <span className="music-btn-icon">{isPlaying ? '❚❚' : '♫'}</span>
            <span className="music-btn-text">
              {musicLoading ? 'Cargando...' : isPlaying ? 'Pausar BTS' : 'Reproducir BTS'}
            </span>
          </button>
        </div>
      </header>

      <main className="overlay">
        <section className={`message-card ${open ? 'open' : ''}`}>
          <p className="eyebrow">Con mucho cariño</p>
          <h1 className="title">
            Feliz Navidad, <span className="name">Monse</span>
          </h1>
          <div className="divider">
            <span />
            <i>❄</i>
            <span />
          </div>

          <div className="message-body">
            <p className="message-text">{MESSAGE}</p>
            <p className="signature">Saludos.</p>
          </div>

          <div className="card-footer">
            <button className="toggle-btn" onClick={() => setOpen((v) => !v)}>
              {open ? 'Ocultar mensaje' : 'Ver mensaje'}
            </button>
            <p className="hint">Mueve un poco la escena ✨</p>
          </div>
        </section>

        <div className="floating-badges" aria-hidden="true">
          <span className="badge b1">🎄</span>
          <span className="badge b2">💗</span>
          <span className="badge b3">✨</span>
        </div>
      </main>

      <aside className={`music-panel ${showPlayer ? 'show' : ''}`} aria-label="Reproductor de música">
        <div className="music-panel-head">
          <div>
            <p className="music-label">Música</p>
            <p className="music-title">BTS — Spring Day</p>
          </div>
          <button className="music-close" onClick={() => setShowPlayer(false)} aria-label="Ocultar reproductor">
            ✕
          </button>
        </div>
        <div className="music-frame-wrap">
          <div ref={playerHostRef} className="music-frame-host" />
        </div>
        <div className="music-panel-foot">
          <p className="music-note">
            {musicError ? musicError : playerReady ? 'Reproduciendo desde YouTube (oficial).' : 'Pulsa “Reproducir BTS” para iniciar la canción.'}
          </p>
          {musicError && (
            <a className="music-link" href="https://www.youtube.com/watch?v=xEeFrLSkMm8" target="_blank" rel="noreferrer">
              Abrir en YouTube
            </a>
          )}
        </div>
      </aside>

      <footer className="footer-note">Hecho con cariño en esta Navidad</footer>
    </div>
  )
}
