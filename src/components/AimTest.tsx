import { useState, useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'

type TestState = 'idle' | 'countdown' | 'playing' | 'result' | 'final'

interface AimResult {
  lockedTime: number
  totalTime: number
  accuracy: number
  grade: string
  comment: string
}

interface FinalRating {
  rank: string
  playerName: string
  playerTeam: string
  description: string
  color: string
}

interface RankConfig {
  name: string
  icon: string
  targetRadius: number
  speedMultiplier: number
  requiredAccuracy: number
  color: string
}

const TEST_DURATION = 30000

const RANK_CONFIGS: RankConfig[] = [
  { name: '青铜', icon: '🟤', targetRadius: 12, speedMultiplier: 0.5, requiredAccuracy: 0, color: '#cd7f32' },
  { name: '白银', icon: '⬜', targetRadius: 10, speedMultiplier: 0.7, requiredAccuracy: 50, color: '#c0c0c0' },
  { name: '黄金', icon: '🟡', targetRadius: 8, speedMultiplier: 1.0, requiredAccuracy: 60, color: '#ffd700' },
  { name: '铂金', icon: '🔵', targetRadius: 6, speedMultiplier: 1.3, requiredAccuracy: 70, color: '#e5e4e2' },
  { name: '钻石', icon: '💎', targetRadius: 5, speedMultiplier: 1.6, requiredAccuracy: 75, color: '#b9f2ff' },
  { name: '大师', icon: '👑', targetRadius: 4, speedMultiplier: 2.0, requiredAccuracy: 85, color: '#ff6b6b' },
  { name: '王者', icon: '🏆', targetRadius: 3, speedMultiplier: 2.5, requiredAccuracy: 95, color: '#ffd700' },
]

function AimTest() {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const animationRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const lockedStartTimeRef = useRef<number>(0)
  const totalLockedTimeRef = useRef<number>(0)
  const isLockedRef = useRef<boolean>(false)
  const lastMouseRef = useRef({ x: 0, y: 0 })
  const cameraAngleRef = useRef({ x: 0, y: 0 })
  const targetsRef = useRef<THREE.Mesh[]>([])

  const [state, setState] = useState<TestState>('idle')
  const [countdown, setCountdown] = useState(3)
  const [currentResult, setCurrentResult] = useState<AimResult | null>(null)
  const [attempts, setAttempts] = useState<AimResult[]>([])
  const [finalRating, setFinalRating] = useState<FinalRating | null>(null)
  const [lockedTime, setLockedTime] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const [currentRankIndex, setCurrentRankIndex] = useState(0)
  const [rankProgress, setRankProgress] = useState(0)
  const [score, setScore] = useState(0)

  const MAX_ATTEMPTS = 3

  const currentRank = RANK_CONFIGS[currentRankIndex]
  const nextRank = RANK_CONFIGS[currentRankIndex + 1]

  const getGrade = (accuracy: number): { grade: string; comment: string } => {
    if (accuracy >= 90) return { grade: 'S+', comment: '神级瞄准！你的锁定能力堪比职业选手！' }
    if (accuracy >= 80) return { grade: 'S', comment: '职业级瞄准！非常出色的追踪能力！' }
    if (accuracy >= 70) return { grade: 'A', comment: '优秀！超越大多数玩家！' }
    if (accuracy >= 60) return { grade: 'B', comment: '良好！还有提升空间！' }
    if (accuracy >= 50) return { grade: 'C', comment: '中等水平，多加练习！' }
    return { grade: 'D', comment: '需要更多练习来提升瞄准能力！' }
  }

  const getFinalRating = (avgAccuracy: number): FinalRating => {
    if (avgAccuracy >= 90) {
      return {
        rank: '狙神级',
        playerName: 'kennyS',
        playerTeam: 'G2 Esports',
        description: 'kennyS级别的瞄准能力！你拥有像狙神一样的精准追踪能力，在CS2中可以成为顶级狙击手！',
        color: '#ffd700'
      }
    } else if (avgAccuracy >= 80) {
      return {
        rank: '瞄准大师',
        playerName: 's1mple',
        playerTeam: 'NAVI',
        description: 's1mple级别的瞄准能力！乌克兰剑圣的恐怖实力，你的追踪已经达到职业水准！',
        color: '#ff6b6b'
      }
    } else if (avgAccuracy >= 70) {
      return {
        rank: '精准射手',
        playerName: 'ZywOo',
        playerTeam: 'Team Vitality',
        description: 'ZywOo级别的瞄准能力！魔男级别的精准度，你的瞄准能力非常出色！',
        color: '#4ecdc4'
      }
    } else if (avgAccuracy >= 60) {
      return {
        rank: '熟练玩家',
        playerName: 'Shroud',
        playerTeam: 'Cloud9',
        description: 'Shroud级别的瞄准能力！前CSGO职业选手的水准，继续努力！',
        color: '#45b7d1'
      }
    } else if (avgAccuracy >= 50) {
      return {
        rank: '普通玩家',
        playerName: 'summit1g',
        playerTeam: 'Streamer',
        description: 'summit1g级别的瞄准能力！优秀的直播选手水准，多加练习可以更上一层楼！',
        color: '#96ceb4'
      }
    } else {
      return {
        rank: '新手玩家',
        playerName: '-',
        playerTeam: '-',
        description: '需要更多练习来提升瞄准能力！建议每天练习10-15分钟！',
        color: '#e67e22'
      }
    }
  }

  const initScene = useCallback(() => {
    if (!containerRef.current) return

    if (rendererRef.current && containerRef.current.contains(rendererRef.current.domElement)) {
      containerRef.current.removeChild(rendererRef.current.domElement)
      rendererRef.current.dispose()
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a0f)
    sceneRef.current = scene

    const container = containerRef.current
    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    const camera = new THREE.PerspectiveCamera(
      90,
      width / height,
      0.1,
      1000
    )
    camera.position.z = 5
    cameraRef.current = camera
    cameraAngleRef.current = { x: 0, y: 0 }

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.autoClear = true
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const ambientLight = new THREE.AmbientLight(0x606060, 0.8)
    scene.add(ambientLight)

    const pointLight = new THREE.PointLight(0xffffff, 2, 100)
    pointLight.position.set(0, 5, 5)
    scene.add(pointLight)

    const pointLight2 = new THREE.PointLight(0xffffff, 1, 100)
    pointLight2.position.set(-5, 5, 5)
    scene.add(pointLight2)

    const pointLight3 = new THREE.PointLight(0xff4444, 1.5, 50)
    pointLight3.position.set(0, 0, 0)
    scene.add(pointLight3)

    const floorGeometry = new THREE.PlaneGeometry(50, 50, 100, 100)
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      roughness: 0.8,
      metalness: 0.2
    })
    const floor = new THREE.Mesh(floorGeometry, floorMaterial)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -2
    scene.add(floor)

    const gridHelper = new THREE.GridHelper(50, 50, 0x444444, 0x222222)
    gridHelper.position.y = -1.99
    scene.add(gridHelper)

    for (let i = 0; i < 3; i++) {
      const wallGeometry = new THREE.PlaneGeometry(50, 20)
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x16162a,
        roughness: 0.9,
        metalness: 0.1,
        side: THREE.DoubleSide
      })
      const wall = new THREE.Mesh(wallGeometry, wallMaterial)
      if (i === 0) {
        wall.position.set(0, 8, -25)
      } else if (i === 1) {
        wall.position.set(-25, 8, 0)
        wall.rotation.y = Math.PI / 2
      } else {
        wall.position.set(25, 8, 0)
        wall.rotation.y = -Math.PI / 2
      }
      scene.add(wall)
    }

    spawnTargets()

    renderer.render(scene, camera)
  }, [])

  const spawnTargets = useCallback(() => {
    if (!sceneRef.current) return

    targetsRef.current.forEach(target => {
      sceneRef.current?.remove(target)
    })
    targetsRef.current = []

    const targetGeometry = new THREE.SphereGeometry(0.8, 32, 32)
    const targetMaterial = new THREE.MeshBasicMaterial({
      color: 0xff0000,
    })
    const target = new THREE.Mesh(targetGeometry, targetMaterial)
    
    target.position.set(0, 0, -3)
    
    target.userData = {
      baseX: 0,
      baseY: 0,
      baseZ: -3,
      amplitudeX: 1.5,
      amplitudeY: 0.5,
      amplitudeZ: 1.5,
      frequencyX: 1,
      frequencyY: 1.5,
      frequencyZ: 0.8,
    }
    
    sceneRef.current.add(target)
    targetsRef.current.push(target)
  }, [currentRankIndex])

  const moveTargets = useCallback(() => {
    const speed = currentRank.speedMultiplier
    const time = Date.now() * 0.001 * speed

    targetsRef.current.forEach((target) => {
      const userData = target.userData
      
      target.position.x = userData.baseX + Math.sin(time * userData.frequencyX) * userData.amplitudeX * 0.5
      target.position.y = userData.baseY + Math.sin(time * userData.frequencyY) * userData.amplitudeY * 0.5
      target.position.z = userData.baseZ + Math.sin(time * userData.frequencyZ) * userData.amplitudeZ * 0.5
      
      target.rotation.x += 0.03 * speed
      target.rotation.y += 0.05 * speed
    })
  }, [currentRank])

  const checkLock = useCallback(() => {
    if (!cameraRef.current || !containerRef.current) return

    let locked = false
    let closestDistance = Infinity

    targetsRef.current.forEach((target) => {
      const vector = new THREE.Vector3()
      vector.setFromMatrixPosition(target.matrixWorld)
      vector.project(cameraRef.current!)

      const centerX = window.innerWidth / 2
      const centerY = window.innerHeight / 2
      
      const targetX = (vector.x * centerX) + centerX
      const targetY = (-vector.y * centerY) + centerY

      const distance = Math.sqrt(
        Math.pow(targetX - window.innerWidth / 2, 2) + 
        Math.pow(targetY - window.innerHeight / 2, 2)
      )

      if (distance < 50) {
        closestDistance = Math.min(closestDistance, distance)
        locked = true
        
        target.scale.setScalar(1.2)
        ;(target.material as THREE.MeshPhongMaterial).emissive.setHex(0xff0000)
      } else {
        target.scale.setScalar(1)
        ;(target.material as THREE.MeshPhongMaterial).emissive.setHex(0x440000)
      }
    })

    if (locked !== isLockedRef.current) {
      isLockedRef.current = locked
      setIsLocked(locked)
      
      if (locked) {
        lockedStartTimeRef.current = performance.now()
      } else {
        if (lockedStartTimeRef.current > 0) {
          const lockDuration = performance.now() - lockedStartTimeRef.current
          totalLockedTimeRef.current += lockDuration
          
          if (lockDuration > 100) {
            setScore(prev => prev + Math.floor(100 - closestDistance))
          }
          lockedStartTimeRef.current = 0
        }
      }
    }
  }, [])

  const updateCamera = useCallback(() => {
    if (!cameraRef.current) return

    const camera = cameraRef.current
    const angle = cameraAngleRef.current

    camera.position.x = Math.sin(angle.y) * Math.cos(angle.x) * 5
    camera.position.y = Math.sin(angle.x) * 5 + 2
    camera.position.z = Math.cos(angle.y) * Math.cos(angle.x) * 5
    
    camera.lookAt(0, 1, 0)
  }, [])

  const animate = useCallback(() => {
    if (state !== 'playing') return

    moveTargets()
    checkLock()
    updateCamera()

    const elapsed = performance.now() - startTimeRef.current
    setTotalTime(Math.round(elapsed))
    
    if (lockedStartTimeRef.current > 0) {
      const currentLocked = Math.round(performance.now() - lockedStartTimeRef.current + totalLockedTimeRef.current)
      setLockedTime(currentLocked)
    } else {
      setLockedTime(Math.round(totalLockedTimeRef.current))
    }

    if (elapsed >= TEST_DURATION) {
      finishTest()
      return
    }

    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current)
    }
    animationRef.current = requestAnimationFrame(animate)
  }, [state, moveTargets, checkLock, updateCamera])

  const finishTest = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }

    const totalElapsed = totalTime > 0 ? totalTime : TEST_DURATION
    const finalLocked = lockedStartTimeRef.current > 0 
      ? totalLockedTimeRef.current + (performance.now() - lockedStartTimeRef.current) 
      : totalLockedTimeRef.current
    const accuracy = Math.round((finalLocked / totalElapsed) * 100)
    
    const { grade, comment } = getGrade(accuracy)
    
    let rankUpMessage = ''
    if (nextRank && accuracy >= nextRank.requiredAccuracy) {
      rankUpMessage = `🎉 恭喜晋升${nextRank.icon} ${nextRank.name}段位！`
      setCurrentRankIndex(prev => Math.min(prev + 1, RANK_CONFIGS.length - 1))
    }
    
    const result: AimResult = {
      lockedTime: Math.round(finalLocked),
      totalTime: totalElapsed,
      accuracy,
      grade,
      comment: rankUpMessage ? `${rankUpMessage} ${comment}` : comment
    }
    
    setCurrentResult(result)
    setLockedTime(Math.round(finalLocked))
    
    const newAttempts = [...attempts, result]
    setAttempts(newAttempts)
    
    if (newAttempts.length >= MAX_ATTEMPTS) {
      const avgAccuracy = Math.round(newAttempts.reduce((sum, r) => sum + r.accuracy, 0) / newAttempts.length)
      setFinalRating(getFinalRating(avgAccuracy))
      setState('final')
    } else {
      setState('result')
    }

    if (containerRef.current) {
      containerRef.current.style.cursor = 'default'
      document.exitFullscreen?.()
    }
  }, [attempts, totalTime, nextRank])

  const startTest = useCallback(() => {
    setState('countdown')
    
    let count = 3
    const countdownInterval = setInterval(() => {
      count--
      setCountdown(count)
      
      if (count <= 0) {
        clearInterval(countdownInterval)
        
        const container = containerRef.current
        if (container && document.fullscreenElement !== container) {
          container.requestFullscreen?.().then(() => {
            setTimeout(() => {
              if (cameraRef.current && rendererRef.current) {
                cameraRef.current.aspect = window.innerWidth / window.innerHeight
                cameraRef.current.updateProjectionMatrix()
                rendererRef.current.setSize(window.innerWidth, window.innerHeight)
              }
            }, 100)
          })
        }
        
        setState('playing')
        startTimeRef.current = performance.now()
        totalLockedTimeRef.current = 0
        lockedStartTimeRef.current = 0
        setLockedTime(0)
        setTotalTime(0)
        setScore(0)
        lastMouseRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
        
        if (container) {
          container.style.cursor = 'none'
        }
      }
    }, 1000)
  }, [])

  const resetTest = useCallback(() => {
    spawnTargets()
    setState('idle')
    setCurrentResult(null)
    if (containerRef.current) {
      containerRef.current.style.cursor = 'default'
    }
  }, [spawnTargets])

  const startNewRound = useCallback(() => {
    setAttempts([])
    setFinalRating(null)
    setCurrentRankIndex(0)
    setRankProgress(0)
    setScore(0)
    initScene()
    setState('idle')
    setCurrentResult(null)
    setLockedTime(0)
    setTotalTime(0)
    if (containerRef.current) {
      containerRef.current.style.cursor = 'default'
    }
  }, [initScene])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (state !== 'playing' || !cameraRef.current) return

    const deltaX = e.clientX - lastMouseRef.current.x
    const deltaY = e.clientY - lastMouseRef.current.y

    cameraAngleRef.current.y -= deltaX * 0.005
    cameraAngleRef.current.x += deltaY * 0.005

    lastMouseRef.current = { x: e.clientX, y: e.clientY }
  }, [state])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (state === 'playing' || state === 'countdown') {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current)
        }
        if (containerRef.current) {
          containerRef.current.style.cursor = 'default'
        }
        document.exitFullscreen?.()
        
        const elapsed = state === 'playing' ? performance.now() - startTimeRef.current : 0
        const finalLocked = lockedStartTimeRef.current > 0 
          ? totalLockedTimeRef.current + (performance.now() - lockedStartTimeRef.current) 
          : totalLockedTimeRef.current
        const accuracy = elapsed > 0 ? Math.round((finalLocked / elapsed) * 100) : 0
        
        const { grade, comment } = getGrade(accuracy)
        const result: AimResult = {
          lockedTime: Math.round(finalLocked),
          totalTime: Math.round(elapsed),
          accuracy,
          grade,
          comment: `测试已取消。${comment}`
        }
        
        setCurrentResult(result)
        setLockedTime(Math.round(finalLocked))
        
        const newAttempts = [...attempts, result]
        setAttempts(newAttempts)
        
        if (newAttempts.length >= MAX_ATTEMPTS) {
          const avgAccuracy = Math.round(newAttempts.reduce((sum, r) => sum + r.accuracy, 0) / newAttempts.length)
          setFinalRating(getFinalRating(avgAccuracy))
          setState('final')
        } else {
          setState('result')
        }
      } else {
        document.exitFullscreen?.()
      }
    }
  }, [state, attempts])

  useEffect(() => {
    initScene()

    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current || !containerRef.current) return
      const container = containerRef.current
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      cameraRef.current.aspect = width / height
      cameraRef.current.updateProjectionMatrix()
      rendererRef.current.setSize(width, height)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('keydown', handleKeyDown)
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
      const container = containerRef.current
      const renderer = rendererRef.current
      if (renderer && container && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
        renderer.dispose()
      }
    }
  }, [initScene, handleMouseMove, handleKeyDown])

  useEffect(() => {
    if (state === 'playing') {
      setTimeout(() => {
        if (cameraRef.current && rendererRef.current) {
          cameraRef.current.aspect = window.innerWidth / window.innerHeight
          cameraRef.current.updateProjectionMatrix()
          rendererRef.current.setSize(window.innerWidth, window.innerHeight)
        }
      }, 150)
      animate()
    }
  }, [state, animate])

  useEffect(() => {
    const renderLoop = () => {
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current)
      }
      requestAnimationFrame(renderLoop)
    }
    
    const animationId = requestAnimationFrame(renderLoop)
    return () => cancelAnimationFrame(animationId)
  }, [])

  useEffect(() => {
    if (currentResult) {
      const progress = nextRank 
        ? Math.min(100, (currentResult.accuracy / nextRank.requiredAccuracy) * 100)
        : 100
      setRankProgress(progress)
    }
  }, [currentResult, nextRank])

  useEffect(() => {
    if (state === 'playing') {
      const interval = setInterval(() => {
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current)
        }
      }, 16)
      return () => clearInterval(interval)
    }
  }, [state])

  const avgAccuracy = attempts.length > 0
    ? Math.round(attempts.reduce((sum, r) => sum + r.accuracy, 0) / attempts.length)
    : 0

  return (
    <div className="aim-test">
      <h2 className="test-title">🎯 瞄准天赋测试</h2>
      
      <div className="rank-display">
        <div className="current-rank">
          <span className="rank-icon">{currentRank.icon}</span>
          <span className="rank-name" style={{ color: currentRank.color }}>{currentRank.name}</span>
        </div>
        {nextRank && (
          <div className="rank-progress">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${rankProgress}%`, backgroundColor: nextRank.color }}
              ></div>
            </div>
            <span className="progress-text">距离 {nextRank.icon} {nextRank.name}: {rankProgress.toFixed(0)}%</span>
          </div>
        )}
      </div>

      <div className="instruction">
        <p>测试说明：移动鼠标控制视角，让准星对准红色目标球！</p>
        <p>当前难度 - 球大小: <span className="highlight">{currentRank.targetRadius}</span> | 速度: <span className="highlight">{currentRank.speedMultiplier}x</span></p>
        <p>每次测试 <span className="highlight">{TEST_DURATION / 1000}秒</span>，共 <span className="highlight">{MAX_ATTEMPTS}次</span></p>
        <p className="progress-text">当前进度: {attempts.length}/{MAX_ATTEMPTS}</p>
        {state === 'playing' && <p className="escape-hint">按 <kbd>ESC</kbd> 退出测试</p>}
      </div>

      {finalRating ? (
        <div className="final-rating-panel">
          <div className="final-header">
            <div className="trophy-icon">🏆</div>
            <h3>综合评分完成！</h3>
          </div>
          
          <div className="final-rank" style={{ color: finalRating.color }}>
            {finalRating.rank}
          </div>
          
          <div className="player-comparison">
            <div className="player-card">
              <div className="player-avatar">🎮</div>
              <div className="player-info">
                <div className="player-name">{finalRating.playerName}</div>
                <div className="player-team">{finalRating.playerTeam}</div>
              </div>
            </div>
            <div className="vs-text">VS</div>
            <div className="player-card you">
              <div className="player-avatar">👤</div>
              <div className="player-info">
                <div className="player-name">你</div>
                <div className="player-team">平均: {avgAccuracy}%</div>
              </div>
            </div>
          </div>
          
          <p className="final-description">{finalRating.description}</p>
          
          <div className="stats-summary">
            <div className="stat-item">
              <span className="stat-label">测试次数</span>
              <span className="stat-value">{attempts.length} 次</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">最高准确率</span>
              <span className="stat-value">{Math.max(...attempts.map(a => a.accuracy))}%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">最低准确率</span>
              <span className="stat-value">{Math.min(...attempts.map(a => a.accuracy))}%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">平均准确率</span>
              <span className="stat-value">{avgAccuracy}%</span>
            </div>
          </div>
          
          <button className="new-round-btn" onClick={startNewRound}>
            🔄 重新测试
          </button>
        </div>
      ) : (
        <>
          <div className={state === 'playing' || state === 'countdown' ? "game-container-fullscreen" : "game-container-small"} ref={containerRef}>
            {state === 'playing' && (
              <div className="crosshair-center">
                <div className="crosshair-line horizontal"></div>
                <div className="crosshair-line vertical"></div>
                <div className="crosshair-dot"></div>
              </div>
            )}

            {state === 'countdown' && (
              <div className="countdown-overlay">
                <div className="countdown-number">{countdown}</div>
              </div>
            )}

            {state === 'playing' && (
              <div className="hud-overlay">
                <div className="hud-score">分数: {score}</div>
                <div className="hud-time">{(TEST_DURATION - totalTime) / 1000 | 0}s</div>
              </div>
            )}
          </div>

          <div className="stats-panel">
            <div className="stat-row">
              <span className="stat-label">锁定时间:</span>
              <span className={`stat-value ${isLocked ? 'locked' : ''}`}>{lockedTime} ms</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">测试时间:</span>
              <span className="stat-value">{totalTime} ms</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">准确率:</span>
              <span className="stat-value">{totalTime > 0 ? Math.round((lockedTime / totalTime) * 100) : 0}%</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">当前分数:</span>
              <span className="stat-value">{score}</span>
            </div>
          </div>

          {state === 'idle' && (
            <div className="start-panel">
              <button className="start-btn" onClick={startTest}>开始测试</button>
            </div>
          )}

          {currentResult && (
            <div className="result-panel">
              <div className="result-grade" style={{ 
                color: currentResult.grade === 'S+' ? '#ffd700' : 
                       currentResult.grade === 'S' ? '#ff6b6b' : 
                       currentResult.grade === 'A' ? '#4ecdc4' : 
                       currentResult.grade === 'B' ? '#45b7d1' : '#96ceb4'
              }}>
                评级: {currentResult.grade}
              </div>
              <div className="result-stats">
                <div className="result-stat">
                  <span>锁定时间: <strong>{currentResult.lockedTime} ms</strong></span>
                </div>
                <div className="result-stat">
                  <span>准确率: <strong>{currentResult.accuracy}%</strong></span>
                </div>
              </div>
              <p className="result-comment">{currentResult.comment}</p>
              <button className="retry-btn" onClick={resetTest}>继续测试</button>
            </div>
          )}

          {attempts.length > 0 && (
            <div className="history-panel">
              <h3>测试记录</h3>
              <div className="history-list">
                {attempts.map((result, index) => (
                  <div key={index} className="history-item">
                    <span className="attempt-num">第 {index + 1} 次</span>
                    <span className="attempt-time">{result.accuracy}%</span>
                  </div>
                ))}
              </div>
              <div className="avg-stat">
                <span>平均准确率: <strong>{avgAccuracy}%</strong></span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default AimTest
