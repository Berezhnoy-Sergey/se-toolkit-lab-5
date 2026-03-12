import { useState, useEffect } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
)

// API Response types
interface ScoreBucket {
  bucket: string
  count: number
}

interface TimelineEntry {
  date: string
  submissions: number
}

interface PassRateEntry {
  task: string
  avg_score: number
  attempts: number
}

interface FetchState<T> {
  status: 'idle' | 'loading' | 'success' | 'error'
  data: T | null
  error: string | null
}

const LABS = ['lab-01', 'lab-02', 'lab-03', 'lab-04', 'lab-05']

function Dashboard() {
  const [selectedLab, setSelectedLab] = useState<string>('lab-05')
  const [scoresState, setScoresState] = useState<FetchState<ScoreBucket[]>>({
    status: 'idle',
    data: null,
    error: null,
  })
  const [timelineState, setTimelineState] = useState<FetchState<TimelineEntry[]>>({
    status: 'idle',
    data: null,
    error: null,
  })
  const [passRatesState, setPassRatesState] = useState<FetchState<PassRateEntry[]>>({
    status: 'idle',
    data: null,
    error: null,
  })

  const getToken = (): string => localStorage.getItem('api_key') ?? ''

  const fetchWithAuth = async <T,>(url: string): Promise<T> => {
    const token = getToken()
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return res.json()
  }

  useEffect(() => {
    const fetchData = async () => {
      setScoresState({ status: 'loading', data: null, error: null })
      setTimelineState({ status: 'loading', data: null, error: null })
      setPassRatesState({ status: 'loading', data: null, error: null })

      try {
        const [scores, timeline, passRates] = await Promise.all([
          fetchWithAuth<ScoreBucket[]>(`/analytics/scores?lab=${selectedLab}`),
          fetchWithAuth<TimelineEntry[]>(`/analytics/timeline?lab=${selectedLab}`),
          fetchWithAuth<PassRateEntry[]>(`/analytics/pass-rates?lab=${selectedLab}`),
        ])

        setScoresState({ status: 'success', data: scores, error: null })
        setTimelineState({ status: 'success', data: timeline, error: null })
        setPassRatesState({ status: 'success', data: passRates, error: null })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        setScoresState({ status: 'error', data: null, error: message })
        setTimelineState({ status: 'error', data: null, error: message })
        setPassRatesState({ status: 'error', data: null, error: message })
      }
    }

    fetchData()
  }, [selectedLab])

  const scoresData = scoresState.data ?? []
  const timelineData = timelineState.data ?? []
  const passRatesData = passRatesState.data ?? []

  const barChartData = {
    labels: scoresData.map((s) => s.bucket),
    datasets: [
      {
        label: 'Number of Submissions',
        data: scoresData.map((s) => s.count),
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
    ],
  }

  const lineChartData = {
    labels: timelineData.map((t) => t.date),
    datasets: [
      {
        label: 'Submissions',
        data: timelineData.map((t) => t.submissions),
        borderColor: 'rgba(75, 192, 192, 1)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1,
      },
    ],
  }

  return (
    <div>
      <header className="app-header">
        <h1>Dashboard</h1>
        <select
          value={selectedLab}
          onChange={(e) => setSelectedLab(e.target.value)}
        >
          {LABS.map((lab) => (
            <option key={lab} value={lab}>
              {lab}
            </option>
          ))}
        </select>
      </header>

      {(scoresState.status === 'loading' ||
        timelineState.status === 'loading' ||
        passRatesState.status === 'loading') && <p>Loading...</p>}

      {(scoresState.status === 'error' ||
        timelineState.status === 'error' ||
        passRatesState.status === 'error') && (
        <p>Error: {scoresState.error ?? timelineState.error ?? passRatesState.error}</p>
      )}

      <div className="dashboard-grid">
        <section className="chart-section">
          <h2>Score Distribution</h2>
          {scoresState.status === 'success' && scoresData.length > 0 ? (
            <Bar data={barChartData} options={{ responsive: true }} />
          ) : (
            <p>No score data available</p>
          )}
        </section>

        <section className="chart-section">
          <h2>Timeline</h2>
          {timelineState.status === 'success' && timelineData.length > 0 ? (
            <Line data={lineChartData} options={{ responsive: true }} />
          ) : (
            <p>No timeline data available</p>
          )}
        </section>
      </div>

      <section className="table-section">
        <h2>Pass Rates per Task</h2>
        {passRatesState.status === 'success' && passRatesData.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Avg Score</th>
                <th>Attempts</th>
              </tr>
            </thead>
            <tbody>
              {passRatesData.map((entry) => (
                <tr key={entry.task}>
                  <td>{entry.task}</td>
                  <td>{entry.avg_score}</td>
                  <td>{entry.attempts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No pass rate data available</p>
        )}
      </section>
    </div>
  )
}

export default Dashboard
