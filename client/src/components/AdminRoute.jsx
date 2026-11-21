import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AdminRoute() {
  const { user, token } = useAuth()
  return user && token && user.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />
}
