import './DepartmentTabs.scss'
import { DEPARTMENTS, ALL } from '../../libs/departments'

type Props = {
  active: string
  onChange: (id: string) => void
  badges: Record<string, number> // сколько продуктов требуют внимания
}

const tabs = [{ id: ALL, label: 'All' }, ...DEPARTMENTS]

const DepartmentTabs = ({ active, onChange, badges }: Props) => (
  <div className="dept-tabs" role="tablist" aria-label="Departments">
    {tabs.map((t) => (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={active === t.id}
        className={`dept-tabs__tab ${active === t.id ? 'dept-tabs__tab--on' : ''}`}
        onClick={() => onChange(t.id)}
      >
        {t.label}
        {badges[t.id] > 0 && <span className="dept-tabs__badge">{badges[t.id]}</span>}
      </button>
    ))}
  </div>
)

export default DepartmentTabs
