
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import './App.css'

const SOURCE_URL = 'https://api.frankfurter.dev/v2/rate/usd/krw'

function formatKST(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

function App() {
  const [reading, setReading] = useState(null)
  const [freshness, setFreshness] = useState('unknown')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [delta, setDelta] = useState(null)

  // Supabase에 이미 저장된 마지막 정상 데이터 불러오기
  const loadLatestReading = async () => {
    const [readingResult, statusResult] = await Promise.all([
      supabase
        .from('t04_daily_readings')
        .select('*')
        .eq('signal_id', 'usd-krw')
        .order('record_date', { ascending: false })
        .limit(2),

      supabase
        .from('t04_reading_status')
        .select('freshness, error_code, updated_at')
        .eq('id', true)
        .maybeSingle(),
    ])

    if (readingResult.error) {
      throw readingResult.error
    }

    const rows = readingResult.data || []

    if (rows.length > 0) {
      setReading(rows[0])

      if (
        rows.length >= 2 &&
        rows[0].unit === rows[1].unit
      ) {
        setDelta(
          Number(rows[0].normalized_value) -
          Number(rows[1].normalized_value)
        )
      } else {
        setDelta(null)
      }
    }

    if (statusResult.error) {
      throw statusResult.error
    }

    if (statusResult.data) {
      setFreshness(statusResult.data.freshness)
    } else if (rows.length > 0) {
      setFreshness('fresh')
    }
  }

  // 화면 최초 진입 시 저장된 데이터 조회
  useEffect(() => {
    loadLatestReading().catch((err) => {
      console.error('저장 데이터 조회 실패:', err.message)
      setError('저장된 데이터를 불러오지 못했습니다.')
    })
  }, [])

  // Edge Function을 통해 환율 조회 및 저장
  const fetchExchangeRate = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke('t04-fetch-rate', {
          body: {},
        })

      if (functionError) {
        throw functionError
      }

      if (!data?.reading || !data?.status) {
        throw new Error('서버 응답 형식이 올바르지 않습니다.')
      }

      setReading(data.reading)
      setFreshness(data.status.freshness)
      setDelta(data.delta ?? null)

    } catch (err) {
      console.error('환율 조회 실패:', err)

      // 실패해도 마지막 정상값은 유지
      try {
        await loadLatestReading()
      } catch (loadError) {
        console.error('마지막 정상값 조회 실패:', loadError)
      }

      setFreshness('stale')
      setError(
        err.message || '환율 조회에 실패했습니다.'
      )
    } finally {
      setLoading(false)
    }
  }

  const isFresh = freshness === 'fresh'
  const statusLabel =
    isFresh ? '정상' :
    freshness === 'stale' ? '오래된 데이터' :
    '대기 중'

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">
            T04 · REAL INFORMATION BOARD
          </p>

          <h1>오늘의 진짜 정보판</h1>

          <p className="subtitle">
            데이터가 안 올 때도 마지막 정상 데이터를 확인할 수 있도록
          </p>
        </div>

        <span
          className={`status ${
            isFresh ? 'status-success' : 'status-pending'
          }`}
        >
          ● {statusLabel}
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
          {reading
            ? Number(reading.normalized_value).toLocaleString('ko-KR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 4,
              })
            : '—'}

          <span> KRW</span>
        </div>

        <p className="rate-date">
          기준일: {reading?.record_date || '아직 조회하지 않았습니다.'}
        </p>

        <button
          className="refresh-button"
          onClick={fetchExchangeRate}
          disabled={loading}
        >
          {loading ? '조회 중...' : '↻ 환율 다시 조회'}
        </button>

        {error && (
          <p className="error-message">
            조회 상태: {error}
          </p>
        )}
      </section>

      <section className="info-grid">
        <article className="info-card">
          <p className="info-label">데이터 출처</p>
          <strong>{reading?.source_name || 'Frankfurter API'}</strong>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            원본 데이터 확인
          </a>
        </article>

        <article className="info-card">
          <p className="info-label">출처 기준 시각</p>
          <strong>
            {reading?.source_observed_at ||
              reading?.source_time ||
              '—'}
          </strong>
        </article>

        <article className="info-card">
          <p className="info-label">마지막 조회 시각</p>
          <strong>
            {formatKST(reading?.fetched_at)}
          </strong>
        </article>

        <article className="info-card">
          <p className="info-label">시간대</p>
          <strong>
            {reading?.record_timezone || 'Asia/Seoul'}
          </strong>
        </article>

        <article className="info-card">
          <p className="info-label">전일 대비 변동</p>
          <strong>
            {delta === null
              ? '비교 데이터 없음'
              : `${delta > 0 ? '+' : ''}${delta.toLocaleString('ko-KR')} KRW`}
          </strong>
        </article>

        <article className="info-card">
          <p className="info-label">데이터 상태</p>
          <strong>
            {isFresh ? 'fresh' : freshness === 'stale' ? 'stale' : '확인 중'}
          </strong>
        </article>
      </section>

      <footer className="dashboard-footer">
        <p>
          본 정보는 Frankfurter의 일별 기준 환율입니다.
        </p>
        <p>T04 데이터 신뢰성 검증 프로젝트</p>
      </footer>
    </main>
  )
}

export default App
