import { useState } from 'react'
import { Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom'
import './App.scss'
import Footer from '../footer/footer';
import Header from '../header/header';
import LoginPage from '../../page/loginPage/LoginPage';
import HomePage from '../../page/homePage/HomePage';

import AddProductPage from '../../page/addProductPage/AddProductPage';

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
  const [loggedIn, setLoggedIn] = useState(false)
  const navigate = useNavigate()

  return (
    <Routes>
      <Route
        path="/login"
        element={<LoginPage onLogin={() => { setLoggedIn(true); navigate('/') }} />}
      />

      {/* Страницы, доступные только после входа */}
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/departments" element={<h2>Departments (soon)</h2>} />
        <Route path="/add-product" element={<AddProductPage />} />
      </Route>
      

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
