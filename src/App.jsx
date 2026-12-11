
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import { fixtures } from './fixtures'
import {
  resetEvaluationState,
  runFixture,
} from './fixtureRunner'
import './App.css'
import { testSupabaseConnection } from './supabaseTest'

const SOURCE_URL = 'https://api.frankfurter.dev/v2/rate/usd/krw'

const FIXTURE_OPTIONS = [
  ['T04-NORMAL-D1-A', '정상 조회 D1-A'],
  ['T04-NORMAL-D1-B', '같은 날짜 갱신 D1-B'],
  ['T04-NORMAL-D2', '다음 날짜 정상 조회 D2'],
  ['T04-TIMEOUT', '시간 초과'],
  ['T04-AUTH-401', '인증 거절 401'],
  ['T04-RATE-429', '호출 제한 429'],
  ['T04-OFFLINE', '네트워크 중단'],
  ['T04-SCHEMA-BREAK', '응답 형식 오류'],
  ['T04-RECOVER-D2', '오류 후 복구 D2'],
]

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

  // fixture 테스트 전용 상태: 실제 환율 저장소와 분리
  const [fixtureState, setFixtureState] = useState(
    () => resetEvaluationState()
  )
  const [selectedFixture, setSelectedFixture] = useState(
    'T04-NORMAL-D1-A'
  )
  const [fixtureMessage, setFixtureMessage] = useState('아직 테스트를 실행하지 않았습니다.')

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

      if (rows.length >= 2 && rows[0].unit === rows[1].unit) {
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

  useEffect(() => {
  testSupabaseConnection()

  loadLatestReading().catch((err) => {
    console.error('저장 데이터 조회 실패:', err.message)
    setError('저장된 데이터를 불러오지 못했습니다.')
  })
}, [])

  const fetchExchangeRate = async () => {
    setLoading(true)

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
      setError('')
    } catch (err) {
      console.error('환율 조회 실패:', err)

      try {
        await loadLatestReading()
      } catch (loadError) {
        console.error('마지막 정상값 조회 실패:', loadError)
      }

      setFreshness('stale')
      setError(err.message || '환율 조회에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  // 선택한 합성 fixture를 테스트 엔진에 전달
  const executeFixture = () => {
    try {
      const fixture = fixtures[selectedFixture]
      const nextState = runFixture(fixtureState, fixture)

      setFixtureState(nextState)
      setFixtureMessage(
        `${fixture.fixture_id}: ${fixture.description_ko}`
      )
    } catch (err) {
      console.error('Fixture 실행 실패:', err)
      setFixtureMessage(`실행 오류: ${err.message}`)
    }
  }

  // 합성 테스트 상태만 초기화
  const resetFixtures = () => {
    setFixtureState(resetEvaluationState())
    setFixtureMessage('테스트 상태를 초기화했습니다.')
  }

  const isFresh = freshness === 'fresh'
  const statusLabel =
    isFresh ? '정상' :
    freshness === 'stale' ? '오래된 데이터' :
    '대기 중'

  const fixtureIsFresh =
    fixtureState.status?.freshness === 'fresh'
  const fixtureStatus =
    fixtureState.status?.freshness || '대기 중'

  const fixtureError =
    fixtureState.status?.error_code || '—'

  const currentFixtureReading = fixtureState.current_reading
  const comparison = fixtureState.last_comparison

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

        <span className={`status ${isFresh ? 'status-success' : 'status-pending'}`}>
          ● {statusLabel}
        </span>
      </header>

      {/* 실제 환율 데이터 영역 */}
      <section className="rate-card">
        <div className="card-heading">
          <div>
            <p className="card-label">USD / KRW</p>
            <h2>미국 달러 · 대한민국 원</h2>
          </div>
          <span className="rate-icon">₩</span>
        </div>

        <p className="rate-label">1 USD 기준 환율 · 일별 기준 환율</p>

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

        {freshness === 'stale' && (
          <aside className="stale-notice" role="status" aria-live="polite">
            <strong>오래된 환율 데이터입니다</strong>
            <p>
              {reading
                ? '새 환율을 가져오지 못해 마지막으로 정상 조회한 값을 표시하고 있습니다.'
                : '환율 조회에 실패했고 표시할 정상 데이터가 없습니다.'}
            </p>
            {reading && (
              <p>
                마지막 정상 조회 시각: <strong>{formatKST(reading.fetched_at)}</strong>
              </p>
            )}
            {error && <p>조회 실패 원인: {error}</p>}
          </aside>
        )}

        <button
          className="refresh-button"
          onClick={fetchExchangeRate}
          disabled={loading}
        >
          {loading ? '조회 중...' : '↻ 환율 다시 조회'}
        </button>

        {error && freshness !== 'stale' && (
          <p className="error-message">조회 상태: {error}</p>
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
            {reading?.source_observed_at || reading?.source_time || '—'}
          </strong>
        </article>

        <article className="info-card">
          <p className="info-label">마지막 조회 시각</p>
          <strong>{formatKST(reading?.fetched_at)}</strong>
        </article>

        <article className="info-card">
          <p className="info-label">시간대</p>
          <strong>{reading?.record_timezone || 'Asia/Seoul'}</strong>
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

      {/* 합성 Fixture 테스트 영역 */}
      <section
        style={{
          marginTop: '36px',
          padding: '24px',
          border: '1px solid #d9dee8',
          borderRadius: '16px',
          background: '#ffffff',
          color: '#202938',
        }}
      >
        <p style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
          T04 · SYNTHETIC FIXTURE TEST
        </p>
        <h2 style={{ margin: '8px 0' }}>데이터 신뢰성 테스트</h2>
        <p style={{ color: '#64748b', lineHeight: 1.6 }}>
          아래 테스트는 제공된 가상 데이터만 사용합니다.
          실제 환율 데이터와 별도로 실행됩니다.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '18px' }}>
          <select
            value={selectedFixture}
            onChange={(event) => setSelectedFixture(event.target.value)}
            style={{
              flex: '1 1 240px',
              minWidth: 0,
              padding: '12px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              background: '#fff',
              color: '#202938',
            }}
          >
            {FIXTURE_OPTIONS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={executeFixture}
            style={{
              padding: '12px 18px',
              border: 0,
              borderRadius: '8px',
              background: '#2563eb',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            선택한 테스트 실행
          </button>

          <button
            type="button"
            onClick={resetFixtures}
            style={{
              padding: '12px 18px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              background: '#fff',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            테스트 초기화
          </button>
        </div>

        <p style={{ marginTop: '16px', color: '#475569', lineHeight: 1.6 }}>
          {fixtureMessage}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
            marginTop: '18px',
          }}
        >
          <div className="info-card">
            <p className="info-label">테스트 상태</p>
            <strong style={{ color: fixtureIsFresh ? '#15803d' : '#b45309' }}>
              {fixtureStatus}
            </strong>
          </div>

          <div className="info-card">
            <p className="info-label">오류 코드</p>
            <strong>{fixtureError}</strong>
          </div>

          <div className="info-card">
            <p className="info-label">저장 행 개수</p>
            <strong>{fixtureState.daily_readings.length}</strong>
          </div>

          <div className="info-card">
            <p className="info-label">마지막 정상값</p>
            <strong>
              {currentFixtureReading
                ? `${currentFixtureReading.normalized_value} ${currentFixtureReading.unit}`
                : '—'}
            </strong>
          </div>

          <div className="info-card">
            <p className="info-label">전일 대비</p>
            <strong>
              {comparison.state === 'comparable'
                ? `${comparison.direction === 'increase' ? '+' : comparison.direction === 'decrease' ? '-' : ''}${comparison.magnitude} ${comparison.unit}`
                : '비교 데이터 없음'}
            </strong>
          </div>

          <div className="info-card">
            <p className="info-label">실행 횟수</p>
            <strong>{fixtureState.sequence}</strong>
          </div>
        </div>

        <h3 style={{ marginTop: '24px', fontSize: '16px' }}>
          일별 테스트 저장 내역
        </h3>

        {fixtureState.daily_readings.length === 0 ? (
          <p style={{ color: '#64748b' }}>저장된 테스트 데이터가 없습니다.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '10px 8px' }}>기준일</th>
                  <th style={{ padding: '10px 8px' }}>값</th>
                  <th style={{ padding: '10px 8px' }}>최초 조회</th>
                  <th style={{ padding: '10px 8px' }}>마지막 갱신</th>
                </tr>
              </thead>
              <tbody>
                {fixtureState.daily_readings.map((row) => (
                  <tr key={row.record_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '10px 8px' }}>{row.record_date}</td>
                    <td style={{ padding: '10px 8px' }}>
                      {row.normalized_value} {row.unit}
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      {formatKST(row.first_fetched_at)}
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      {formatKST(row.last_fetched_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p style={{ marginTop: '16px', fontSize: '12px', color: '#64748b', lineHeight: 1.6 }}>
          안내: 이 영역은 브라우저 메모리에서만 동작합니다.
          새로고침하면 테스트 상태가 초기화되며, 실제 환율 저장 데이터에는 영향을 주지 않습니다.
        </p>
      </section>

      <footer className="dashboard-footer">
        <p>본 정보는 Frankfurter의 일별 기준 환율입니다.</p>
        <p>T04 데이터 신뢰성 검증 프로젝트</p>
      </footer>
    </main>
  )
}

export default App
