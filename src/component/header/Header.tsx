import './header.scss'
import { supabase } from '../../supa/supabase'
import { Link, useNavigate } from 'react-router-dom'
import useProfileStore from '../../store/profileStore'

const Header = () => {
    const navigate = useNavigate()
    const profile = useProfileStore((state) => state.profile)

    const handleLogout = async () => {
        const { error } = await supabase.auth.signOut()

        if (error) {
            console.error('Logout error:', error.message)
            return
        }

        navigate('/login')
    }

    return (
        <header className="header">
            <Link to="/" className="header__title-link">
                <h2 className="header__title">ShelfLife</h2>
            </Link>

            <nav className="header__nav">
                {profile && (
                    <span className="header__who">
                        {profile.displayName ?? profile.departments.join(', ')}
                    </span>
                )}
                <Link to="/report" className="header__link">Report</Link>
                <button
                    className="header__logout"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </nav>
        </header>
    )
}

export default Header