import './header.scss'
import { supabase } from '../../supa/supabase'
import { useNavigate } from 'react-router-dom'

const Header = () => {
    const navigate = useNavigate()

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
            <h2 className="header__title">Shelf-Life</h2>

            <button
                className="header__logout"
                onClick={handleLogout}
            >
                Logout
            </button>
        </header>
    )
}

export default Header