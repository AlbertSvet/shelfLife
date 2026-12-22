import './PlaceTabs.scss'
import { ALL } from '../../libs/departments'
import { PLACES } from '../../libs/places'

type Props = {
  active: string
  onChange: (id: string) => void
  badges: Record<string, number> // сколько продуктов требуют внимания
}

const tabs = [{ id: ALL, label: 'All' }, ...PLACES]

const PlaceTabs = ({ active, onChange, badges }: Props) => (
  <div className="place-tabs" role="group" aria-label="Storage place">
    {tabs.map((t) => (
      <button
        key={t.id}
        type="button"
        aria-pressed={active === t.id}
        className={`place-tabs__tab ${active === t.id ? 'place-tabs__tab--on' : ''}`}
        onClick={() => onChange(t.id)}
      >
        {t.label}
        {badges[t.id] > 0 && <span className="place-tabs__badge">{badges[t.id]}</span>}
      </button>
    ))}
  </div>
)

export default PlaceTabs
