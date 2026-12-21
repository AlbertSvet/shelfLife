import { Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom'
import './App.scss'
import ProtectedRoute from '../protectedRoute/ProtectedRoute'
import Footer from '../footer/Footer'
import Header from '../header/Header'
import LoginPage from '../../page/loginPage/LoginPage'
import HomePage from '../../page/homePage/HomePage'
import AddProductPage from '../../page/addProductPage/AddProductPage'
import ReportPage from '../../page/reportPage/ReportPage'

// Общая обёртка для страниц после входа
function Layout() {
  return (
    <div className="App">
      <Header />
      <Outlet />
      <Footer />
    </div>
  )
}

function App() {
  const navigate = useNavigate()

  return (




    <Routes>
      <Route path="/login" element={<LoginPage onLogin={() => navigate('/')} />} />

        <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/departments" element={<h2>Departments (soon)</h2>} />
                <Route path="/add-product" element={<AddProductPage />} />
                <Route path="/report" element={<ReportPage />} />
            </Route>
        </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
