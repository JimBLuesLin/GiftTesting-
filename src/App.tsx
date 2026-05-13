import { useState } from 'react'
import Header from './components/Header'
import ReactionTest from './components/ReactionTest'
import AimTest from './components/AimTest'

type TestType = 'reaction' | 'aim'

function App() {
  const [activeTest, setActiveTest] = useState<TestType>('reaction')

  const tests = [
    { id: 'reaction' as TestType, name: '⚡ 反应速度', description: '测试您的反应速度' },
    { id: 'aim' as TestType, name: '🎯 瞄准天赋', description: '测试您的瞄准能力' }
  ]

  return (
    <div className="app">
      <Header title="天赋测试" />
      
      <nav className="test-nav">
        <div className="nav-container">
          {tests.map((test) => (
            <button
              key={test.id}
              className={`nav-button ${activeTest === test.id ? 'active' : ''}`}
              onClick={() => setActiveTest(test.id)}
            >
              <span className="nav-icon">{test.name.split(' ')[0]}</span>
              <span className="nav-info">
                <span className="nav-name">{test.name.split(' ')[1]}</span>
                <span className="nav-desc">{test.description}</span>
              </span>
            </button>
          ))}
        </div>
      </nav>

      <main className="content">
        {activeTest === 'reaction' && <ReactionTest />}
        {activeTest === 'aim' && <AimTest />}
      </main>
    </div>
  )
}

export default App