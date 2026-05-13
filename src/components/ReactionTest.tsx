import { useState, useEffect, useCallback, useRef } from 'react'

type TestState = 'idle' | 'waiting' | 'ready' | 'go' | 'result' | 'final'

interface ReactionResult {
  time: number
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

const MAX_ATTEMPTS = 10

function ReactionTest() {
  const [state, setState] = useState<TestState>('idle')
  const [result, setResult] = useState<ReactionResult | null>(null)
  const [attempts, setAttempts] = useState<number[]>([])
  const [finalRating, setFinalRating] = useState<FinalRating | null>(null)
  const startTimeRef = useRef<number>(0)
  const timeoutRef = useRef<number | null>(null)

  const getGrade = (time: number): { grade: string; comment: string } => {
    if (time < 200) return { grade: 'S+', comment: '传奇级反应！你是天生的电竞选手！' }
    if (time < 250) return { grade: 'S', comment: '职业级反应！非常出色！' }
    if (time < 300) return { grade: 'A', comment: '优秀！超越大多数人！' }
    if (time < 350) return { grade: 'B', comment: '良好！还有提升空间！' }
    if (time < 400) return { grade: 'C', comment: '中等水平，多加练习！' }
    return { grade: 'D', comment: '需要更多练习来提升反应速度！' }
  }

  const getFinalRating = (avgTime: number): FinalRating => {
    if (avgTime < 180) {
      return {
        rank: '超越神级',
        playerName: 'donk',
        playerTeam: 'Spirit',
        description: '你的反应速度超越了现役顶级选手！donk级别的反应速度，在CS2职业选手中也是天花板级别的存在！',
        color: '#ffd700'
      }
    } else if (avgTime < 195) {
      return {
        rank: '神话级',
        playerName: 'ZywOo',
        playerTeam: 'Team Vitality',
        description: 'ZywOo级别的反应速度！你拥有像"魔男"一样的恐怖反应，在FPS游戏中几乎无人能敌！',
        color: '#ff6b6b'
      }
    } else if (avgTime < 210) {
      return {
        rank: '传奇级',
        playerName: 'Faker',
        playerTeam: 'T1',
        description: 'Faker级别的反应速度！大魔王级别的神经反应，在英雄联盟中足以称霸中路！',
        color: '#4ecdc4'
      }
    } else if (avgTime < 230) {
      return {
        rank: '宗师级',
        playerName: 's1mple',
        playerTeam: 'NAVI',
        description: 's1mple级别的反应速度！乌克兰剑圣的恐怖实力，你的反应已经达到职业水准！',
        color: '#45b7d1'
      }
    } else if (avgTime < 250) {
      return {
        rank: '大师级',
        playerName: 'kennyS',
        playerTeam: 'G2 Esports',
        description: 'kennyS级别的反应速度！"狙神"级别的瞄准反应，你具备成为职业选手的潜力！',
        color: '#96ceb4'
      }
    } else if (avgTime < 280) {
      return {
        rank: '钻石级',
        playerName: 'Shroud',
        playerTeam: 'Cloud9',
        description: 'Shroud级别的反应速度！前CSGO职业选手的水准，你的反应在业余玩家中已经非常出色！',
        color: '#9b59b6'
      }
    } else if (avgTime < 320) {
      return {
        rank: '白金级',
        playerName: 'summit1g',
        playerTeam: 'Streamer',
        description: 'summit1g级别的反应速度！优秀的直播选手水准，多加练习可以更上一层楼！',
        color: '#3498db'
      }
    } else if (avgTime < 360) {
      return {
        rank: '黄金级',
        playerName: '普通玩家',
        playerTeam: '-',
        description: '黄金级别的反应速度！超过平均水平，但距离职业选手还有一定差距，继续加油！',
        color: '#f1c40f'
      }
    } else {
      return {
        rank: '白银级',
        playerName: '新手玩家',
        playerTeam: '-',
        description: '白银级别的反应速度！需要更多练习来提升反应速度，可以尝试每天练习5-10分钟！',
        color: '#e67e22'
      }
    }
  }

  const startTest = useCallback(() => {
    setState('waiting')
    
    const waitTime = Math.random() * 2000 + 1000
    
    timeoutRef.current = window.setTimeout(() => {
      setState('ready')
      
      setTimeout(() => {
        setState('go')
        startTimeRef.current = performance.now()
      }, 500)
    }, waitTime)
  }, [])

  const handleClick = useCallback(() => {
    if (state === 'waiting') {
      setState('idle')
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      setResult({ time: -1, grade: '失误', comment: '过早点击！请等待绿色提示！' })
    } else if (state === 'ready') {
      setState('idle')
      setResult({ time: -1, grade: '失误', comment: '过早点击！请等待绿色提示！' })
    } else if (state === 'go') {
      const reactionTime = Math.round(performance.now() - startTimeRef.current)
      const { grade, comment } = getGrade(reactionTime)
      setResult({ time: reactionTime, grade, comment })
      
      const newAttempts = [...attempts, reactionTime]
      setAttempts(newAttempts)
      
      if (newAttempts.length >= MAX_ATTEMPTS) {
        const avgTime = Math.round(newAttempts.reduce((a, b) => a + b, 0) / newAttempts.length)
        setFinalRating(getFinalRating(avgTime))
        setState('final')
      } else {
        setState('result')
      }
    }
  }, [state, attempts])

  const resetTest = useCallback(() => {
    setState('idle')
    setResult(null)
  }, [])

  const clearHistory = useCallback(() => {
    setAttempts([])
    setFinalRating(null)
  }, [])

  const startNewRound = useCallback(() => {
    setAttempts([])
    setFinalRating(null)
    setState('idle')
    setResult(null)
  }, [])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const avgTime = attempts.length > 0 
    ? Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length) 
    : 0

  return (
    <div className="reaction-test">
      <h2 className="test-title">⚡ 反应速度测试</h2>
      
      <div className="instruction">
        <p>测试说明：等待屏幕变绿后，立即点击！</p>
        <p>完成 <span className="highlight">{MAX_ATTEMPTS} 次测试</span> 后将生成综合评分！</p>
        <p className="progress-text">当前进度: {attempts.length}/{MAX_ATTEMPTS}</p>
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
                <div className="player-team">平均: {avgTime}ms</div>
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
              <span className="stat-label">最快反应</span>
              <span className="stat-value">{Math.min(...attempts)} ms</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">最慢反应</span>
              <span className="stat-value">{Math.max(...attempts)} ms</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">平均反应</span>
              <span className="stat-value">{avgTime} ms</span>
            </div>
          </div>
          
          <button className="new-round-btn" onClick={startNewRound}>
            🔄 重新测试
          </button>
        </div>
      ) : (
        <>
          <div 
            className={`click-area ${state}`}
            onClick={state !== 'result' && state !== 'idle' ? handleClick : undefined}
          >
            {state === 'idle' && (
              <div className="click-content">
                <div className="icon">🎮</div>
                <p>准备开始测试</p>
                <button className="start-btn" onClick={(e) => { e.stopPropagation(); startTest(); }}>
                  开始测试
                </button>
              </div>
            )}
            
            {state === 'waiting' && (
              <div className="click-content">
                <div className="icon">⏳</div>
                <p>等待...</p>
                <p className="hint">变绿后立即点击！</p>
              </div>
            )}
            
            {state === 'ready' && (
              <div className="click-content">
                <div className="icon">⚠️</div>
                <p>准备...</p>
              </div>
            )}
            
            {state === 'go' && (
              <div className="click-content">
                <div className="icon">🎯</div>
                <p>点击！</p>
              </div>
            )}
          </div>

          {result && (
            <div className="result-panel">
              {result.time > 0 ? (
                <>
                  <div className="result-grade" style={{ 
                    color: result.grade === 'S+' ? '#ffd700' : 
                           result.grade === 'S' ? '#ff6b6b' : 
                           result.grade === 'A' ? '#4ecdc4' : 
                           result.grade === 'B' ? '#45b7d1' : '#96ceb4'
                  }}>
                    评级: {result.grade}
                  </div>
                  <div className="result-time">
                    反应时间: <span className="time-value">{result.time} ms</span>
                  </div>
                  <p className="result-comment">{result.comment}</p>
                </>
              ) : (
                <>
                  <div className="result-grade error">❌ {result.grade}</div>
                  <p className="result-comment">{result.comment}</p>
                </>
              )}
              <button className="retry-btn" onClick={resetTest}>再来一次</button>
            </div>
          )}

          {attempts.length > 0 && (
            <div className="history-panel">
              <h3>测试记录</h3>
              <div className="history-list">
                {attempts.map((time, index) => (
                  <div key={index} className="history-item">
                    <span className="attempt-num">第 {index + 1} 次</span>
                    <span className="attempt-time">{time} ms</span>
                  </div>
                ))}
              </div>
              <div className="avg-stat">
                <span>平均反应时间: <strong>{avgTime} ms</strong></span>
              </div>
              <button className="clear-btn" onClick={clearHistory}>清空记录</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ReactionTest