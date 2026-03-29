import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

// Layout
import { AppShell } from '@/components/layout/AppShell'

import { DashboardPage }  from '@/pages/DashboardPage'
import { CollectionPage } from '@/pages/CollectionPage'
import { ScanPage }       from '@/pages/ScanPage'
import {
  CardDetailPage, BreaksPage, BreakDetailPage,
  SettingsPage, LoginPage, SignupPage,
  ResetPasswordPage, LandingPage,
} from '@/pages/index'

// Guards
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <FullScreenLoader />
  if (session) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function FullScreenLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-wrhs-bg">
      <div className="flex flex-col items-center gap-4">
        <div className="font-display text-4xl tracking-widest text-wrhs-text">
          THE <span className="text-wrhs-accent">WRHS</span>
        </div>
        <div className="h-px w-24 bg-gradient-to-r from-transparent via-wrhs-accent to-transparent animate-pulse" />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login"          element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
      <Route path="/signup"         element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected routes — wrapped in AppShell (sidebar + nav) */}
      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route path="/dashboard"          element={<DashboardPage />} />
        <Route path="/collection"         element={<CollectionPage />} />
        <Route path="/collection/:id"     element={<CardDetailPage />} />
        <Route path="/scan"               element={<ScanPage />} />
        <Route path="/breaks"             element={<BreaksPage />} />
        <Route path="/breaks/:id"         element={<BreakDetailPage />} />
        <Route path="/settings"           element={<SettingsPage />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
