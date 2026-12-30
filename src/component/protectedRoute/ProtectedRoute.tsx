import { Navigate, Outlet } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../../supa/supabase'
import useProfileStore from '../../store/profileStore'

export default function ProtectedRoute() {
    const [loading, setLoading] = useState(true)
    const [isAuthenticated, setIsAuthenticated] = useState(false)

    const profile = useProfileStore((state) => state.profile)
    const status = useProfileStore((state) => state.status)
    const loadProfile = useProfileStore((state) => state.load)
    const clearProfile = useProfileStore((state) => state.clear)

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setIsAuthenticated(Boolean(data.session))
            if (data.session) loadProfile()
            setLoading(false)
        })

        const { data: listener } = supabase.auth.onAuthStateChange(
            (event, session) => {
                setIsAuthenticated(Boolean(session))
                if (!session) {
                    clearProfile()
                } else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                    loadProfile()
                }
                setLoading(false)
            }
        )

        return () => {
            listener.subscription.unsubscribe()
        }
    }, [loadProfile, clearProfile])

    if (loading) {
        return <p>Loading...</p>
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    if (status === 'idle' || status === 'loading') {
        return <p>Loading...</p>
    }

    if (status === 'error') {
        return (
            <main className="login">
                <p className="login__error" role="alert">
                    Could not load your account. Check the connection and try again.
                </p>
                <button type="button" className="login__btn" onClick={() => loadProfile()}>
                    Retry
                </button>
            </main>
        )
    }

    if (!profile) {
        return (
            <main className="login">
                <p className="login__error" role="alert">
                    This account is not set up yet. Contact the administrator.
                </p>
                <button
                    type="button"
                    className="login__btn"
                    onClick={() => supabase.auth.signOut()}
                >
                    Log out
                </button>
            </main>
        )
    }

    return <Outlet />
}
