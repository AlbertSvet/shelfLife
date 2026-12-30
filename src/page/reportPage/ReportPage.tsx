import './ReportPage.scss'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../supa/supabase'
import { DEPARTMENTS, allowedDepartments } from '../../libs/departments'
import useProfileStore from '../../store/profileStore'
import { friendlyError } from '../../libs/errors'
import { formatDate } from '../../libs/dates'

type Row = {
  id: string
  name: string
  department: string
  quantity: number
  unit: string
  status: 'wasted'
  reason: string | null
  closed_at: string
}

const REASON_LABEL: Record<string, string> = {
  expired: 'Expired',
  damaged: 'Damaged',
}

// Отчётный период: с 26-го по 25-е. Меняется в одном месте.
const START_DAY = 21
// Первый отчёт начинается с этой даты, всё что закрыто раньше (тесты) не считается
const FIRST_REPORT_DATE = '2026-12-21'
// Катар = UTC+3 без перехода на летнее время
const TZ = '+03:00'

const pad = (n: number) => String(n).padStart(2, '0')

// Период хранится как число: год * 12 + месяц, в котором он НАЧИНАЕТСЯ
function qatarToday(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Qatar' }) // YYYY-MM-DD
}

function periodOf(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  const idx = y * 12 + (m - 1)
  return d >= START_DAY ? idx : idx - 1
}

function dayStr(idx: number, day: number): string {
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}-${pad(day)}`
}

function bounds(idx: number) {
  let from = dayStr(idx, START_DAY)
  if (from < FIRST_REPORT_DATE) from = FIRST_REPORT_DATE
  const to = dayStr(idx + 1, START_DAY) // конец не включается
  return { from, to }
}

function periodLabel(idx: number) {
  const { from } = bounds(idx)
  return `${formatDate(from)} – ${formatDate(dayStr(idx + 1, START_DAY - 1))}`
}

const FIRST_PERIOD = periodOf(FIRST_REPORT_DATE)

function formatQty(q: number, unit: string) {
  return `${Number.isInteger(q) ? q : q.toFixed(2)} ${unit}`
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Qatar',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function deptLabel(id: string) {
  return DEPARTMENTS.find((d) => d.id === id)?.label ?? id
}

export default function ReportPage() {
  const currentPeriod = useMemo(() => periodOf(qatarToday()), [])
  const [period, setPeriod] = useState<number>(currentPeriod)
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Отчёт только по отделам аккаунта (админ видит все); в базе то же ограничивают правила доступа
  const profile = useProfileStore((state) => state.profile)
  const allowedKey = allowedDepartments(profile?.departments).join(',')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { from, to } = bounds(period)
    const allowed = allowedKey ? allowedKey.split(',') : []
    if (allowed.length === 0) {
      setRows([])
      setLoading(false)
      return
    }
    const { data, error: err } = await supabase
      .from('products')
      .select('id, name, department, quantity, unit, status, reason, closed_at')
      .eq('status', 'wasted')
      .in('department', allowed)
      .gte('closed_at', `${from}T00:00:00${TZ}`)
      .lt('closed_at', `${to}T00:00:00${TZ}`)
      .order('closed_at', { ascending: false })
      .limit(2000)

    if (err) {
      setError(friendlyError(err))
    } else {
      setRows(
        (data ?? []).map((r) => ({
          ...r,
          quantity: Number(r.quantity),
        })) as Row[],
      )
    }
    setLoading(false)
  }, [period, allowedKey])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    const deptIds = [...DEPARTMENTS.map((d) => d.id as string)]
    for (const r of rows) if (!deptIds.includes(r.department)) deptIds.push(r.department)
    const byDept = deptIds
      .map((id) => ({ id, wasted: rows.filter((r) => r.department === id).length }))
      .filter((d) => d.wasted > 0)
    return { byDept }
  }, [rows])

  return (
    <main className="report">
      <h1 className="report__title">Waste report</h1>

      <div className="report__pager">
        <button
          type="button"
          className="report__nav"
          aria-label="Previous period"
          disabled={period <= FIRST_PERIOD}
          onClick={() => setPeriod(period - 1)}
        >
          ‹
        </button>
        <div className="report__range">
          <strong>{periodLabel(period)}</strong>
          <small>{period === currentPeriod ? 'Current period' : 'Past period'}</small>
        </div>
        <button
          type="button"
          className="report__nav"
          aria-label="Next period"
          disabled={period >= currentPeriod}
          onClick={() => setPeriod(period + 1)}
        >
          ›
        </button>
      </div>

      {error && (
        <div className="report__error" role="alert">
          {error}{' '}
          <button type="button" className="report__retry" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {loading && <p className="report__muted">Loading…</p>}

      {!loading && !error && rows.length === 0 && (
        <p className="report__muted">No wasted products in this period.</p>
      )}

      {!loading && !error && rows.length > 0 && (
        <>
          <section className="report__cards">
            <div className="report__card report__card--waste">
              <span className="report__num">{rows.length}</span>
              <span className="report__cap">Wasted items</span>
            </div>
          </section>

          {allowedKey.includes(',') && (
          <section className="report__block">
            <h2 className="report__h">By department</h2>
            <table className="report__table">
              <thead>
                <tr>
                  <th>Dept</th>
                  <th>Wasted</th>
                </tr>
              </thead>
              <tbody>
                {stats.byDept.map((d) => (
                  <tr key={d.id}>
                    <td>{deptLabel(d.id)}</td>
                    <td className="report__bad">{d.wasted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          )}

          <section className="report__block">
            <h2 className="report__h">Wasted items</h2>
            <ul className="report__log">
              {rows.slice(0, 50).map((r) => (
                <li key={r.id}>
                  <div>
                    <strong>{r.name}</strong>
                    <small>
                      {deptLabel(r.department)} · {formatQty(r.quantity, r.unit)} ·{' '}
                      {REASON_LABEL[r.reason ?? ''] ?? r.reason ?? '—'}
                    </small>
                  </div>
                  <time>{formatWhen(r.closed_at)}</time>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  )
}
