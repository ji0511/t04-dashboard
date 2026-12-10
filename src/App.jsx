
import { useState } from 'react'
import './App.css'

const API_URL = 'https://api.frankfurter.dev/v2/rate/usd/krw'

function App() {
  const [reading, setReading] = useState(null)
  const [fetchedAt, setFetchedAt] = useState(null)
  const [status, setStatus] = useState('대기 중')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchExchangeRate = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const data = await response.json()

      if (
        typeof data.rate !== 'number' ||
        !data.date ||
        data.base !== 'USD' ||
        data.quote !== 'KRW'
      ) {
        throw new Error('응답 데이터 형식이 올바르지 않습니다.')
      }

      setReading(data)
      setFetchedAt(new Date().toLocaleString('ko-KR', {
        timeZone: 'Asia/Seoul',
        dateStyle: 'medium',
        timeStyle: 'medium',
      }))
      setStatus('정상')
    } catch (err) {
      setStatus('오류')
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">T04 · REAL INFORMATION BOARD</p>
          <h1>오늘의 진짜 정보판</h1>
          <p className="subtitle">
            데이터가 안 올 때도 마지막 정상 데이터를 확인할 수 있도록
          </p>
        </div>
        <span className={`status status-${status === '정상' ? 'success' : 'pending'}`}>
          ● {status}
        </span>
      </header>

      <section className="rate-card">
        <div className="card-heading">
          <div>
            <p className="card-label">USD / KRW</p>
            <h2>미국 달러 · 대한민국 원</h2>
          </div>
          <span className="rate-icon">₩</span>
        </div>

        <p className="rate-label">1 USD 기준 환율</p>

        <div className="rate-value">
          {reading ? reading.rate.toLocaleString('ko-KR') : '—'}
          <span> KRW</span>
        </div>

        <p className="rate-date">
          기준일: {reading ? reading.date : '아직 조회하지 않았습니다.'}
        </p>

        <button
          className="refresh-button"
          onClick={fetchExchangeRate}
          disabled={loading}
        >
          {loading ? '조회 중...' : '↻ 환율 다시 조회'}
        </button>

        {error && <p className="error-message">조회 실패: {error}</p>}
      </section>

      <section className="info-grid">
        <article className="info-card">
          <p className="info-label">데이터 출처</p>
          <strong>Frankfurter API</strong>
          <a href={API_URL} target="_blank" rel="noreferrer">
            원본 데이터 확인
          </a>
        </article>

        <article className="info-card">
          <p className="info-label">출처 기준 시각</p>
          <strong>{reading ? reading.date : '—'}</strong>
        </article>

        <article className="info-card">
          <p className="info-label">마지막 조회 시각</p>
          <strong>{fetchedAt || '아직 조회 전'}</strong>
        </article>

        <article className="info-card">
          <p className="info-label">시간대</p>
          <strong>Asia/Seoul (KST)</strong>
        </article>
      </section>

      <footer className="dashboard-footer">
        <p>본 정보는 Frankfurter의 일별 기준 환율입니다.</p>
        <p>T04 데이터 신뢰성 검증 프로젝트</p>
      </footer>
    </main>
  )
}

export default App
