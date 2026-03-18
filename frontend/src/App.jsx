import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Sidebar from './components/common/Sidebar'
import Dashboard from './pages/Dashboard'
import MaterialsPage from './pages/MaterialsPage'
import BeamCalculatorPage from './pages/BeamCalculatorPage'
import { useDimensionStore } from './store/dimensionStore'
import './index.css'

// Placeholder pages for routes not yet built
const ComingSoon = ({ title }) => (
  <div>
    <div className="page-header">
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">Coming in a future phase.</p>
    </div>
    <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
      🚧 This module is planned but not yet implemented.
    </div>
  </div>
)

export default function App() {
  // Theme lives in App and is passed down; persisted in localStorage
  const [theme, setTheme] = useState(
    () => localStorage.getItem('engg-hub-theme') || 'dark'
  )

  // Sidebar collapse state — persisted in localStorage
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('engg-hub-sidebar-collapsed') === 'true'
  )

  const fetchDimensions = useDimensionStore(s => s.fetchDimensions)

  useEffect(() => {
    // Initialize the global parameter registry
    fetchDimensions()
  }, [fetchDimensions])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('engg-hub-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-sidebar', sidebarCollapsed ? 'collapsed' : 'expanded')
    localStorage.setItem('engg-hub-sidebar-collapsed', sidebarCollapsed)
  }, [sidebarCollapsed])

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark')
  const toggleSidebar = () => setSidebarCollapsed(c => !c)

  return (
    <BrowserRouter>
      {/* Global Toast notifications (unit mismatches, errors, etc.) */}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'transparent',
            boxShadow: 'none',
            padding: 0,
          },
        }}
      />

      <div className={`app-layout ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
        <Sidebar
          theme={theme}
          onToggleTheme={toggleTheme}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />

        <main className={`main-content ${sidebarCollapsed ? 'main-content-expanded' : ''}`} id="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/materials" element={<MaterialsPage />} />
            <Route path="/projects/:id" element={<ComingSoon title="Project Details" />} />
            <Route path="/guidelines" element={<ComingSoon title="Manufacturing Guidelines" />} />
            <Route path="/calc/beam" element={<BeamCalculatorPage />} />
            <Route path="/calc/sheet-metal" element={<ComingSoon title="Sheet Metal Calculator" />} />
            <Route path="/calc/ip-casing" element={<ComingSoon title="IP / Casing Design" />} />
            <Route path="/settings" element={<ComingSoon title="Settings" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
