import { NavLink } from 'react-router-dom'
import {
    LayoutDashboard, Database, Calculator,
    Layers, Settings, FlaskConical, Cog,
    ChevronLeft, ChevronRight,
} from 'lucide-react'
import { useUnitStore, UNIT_SYSTEMS } from '../../store/unitStore'

const NAV_SECTIONS = [
    {
        label: 'Overview',
        items: [
            { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
        ],
    },
    {
        label: 'Knowledge Base',
        items: [
            { to: '/materials', icon: Database, label: 'Material Data Sheets' },
            { to: '/guidelines', icon: Layers, label: 'Mfg. Guidelines' },
        ],
    },
    {
        label: 'Calculators',
        items: [
            { to: '/calc/beam', icon: Calculator, label: 'Beam Analysis' },
            { to: '/calc/sheet-metal', icon: Cog, label: 'Sheet Metal' },
            { to: '/calc/ip-casing', icon: FlaskConical, label: 'IP / Casing' },
        ],
    },
    {
        label: 'System',
        items: [
            { to: '/settings', icon: Settings, label: 'Settings' },
        ],
    },
]

// -----------------------------------------------------------------------
// Unit system pill toggle
// -----------------------------------------------------------------------
function UnitSystemToggle() {
    const { system, setSystem } = useUnitStore()

    return (
        <div
            style={{
                display: 'flex',
                background: 'var(--glass-bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 3,
                gap: 2,
            }}
            role="group"
            aria-label="Unit system selector"
        >
            {Object.entries(UNIT_SYSTEMS).map(([key, { label }]) => {
                const active = system === key
                return (
                    <button
                        key={key}
                        id={`unit-system-${key}`}
                        onClick={() => setSystem(key)}
                        aria-pressed={active}
                        aria-label={`Switch to ${label}`}
                        style={{
                            flex: 1,
                            padding: '0.3rem 0',
                            border: 'none',
                            borderRadius: 6,
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            letterSpacing: '0.03em',
                            transition: 'all 0.18s ease',
                            background: active ? 'var(--color-accent)' : 'transparent',
                            color: active ? '#fff' : 'var(--text-secondary)',
                            boxShadow: active ? '0 2px 8px var(--color-accent-glow)' : 'none',
                        }}
                    >
                        {key === 'metric' ? 'SI' : 'IMP'}
                    </button>
                )
            })}
        </div>
    )
}

// -----------------------------------------------------------------------
// Sidebar component
// -----------------------------------------------------------------------
export default function Sidebar({ theme, onToggleTheme, collapsed, onToggleCollapse }) {
    const system = useUnitStore(s => s.system)
    const systemLabel = UNIT_SYSTEMS[system].label

    return (
        <aside
            className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}
            role="navigation"
            aria-label="Main navigation"
        >
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon" aria-hidden="true">⚙</div>
                {!collapsed && (
                    <div>
                        <div className="sidebar-logo-text">EngHub Pro</div>
                        <div className="sidebar-logo-version">v4.0 · Phase 1</div>
                    </div>
                )}
            </div>

            {/* Unit System Toggle — global, at top of nav */}
            {!collapsed && (
                <div style={{ padding: '0.75rem 0.75rem 0' }}>
                    <div style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
                        Unit System
                    </div>
                    <UnitSystemToggle />
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.3rem', fontFamily: 'Roboto Mono, monospace' }}>
                        Active: {systemLabel}
                    </div>
                </div>
            )}

            {/* Navigation */}
            <nav className="sidebar-nav" style={{ marginTop: '0.5rem' }}>
                {NAV_SECTIONS.map(section => (
                    <div key={section.label}>
                        {!collapsed && <div className="sidebar-section-label">{section.label}</div>}
                        {section.items.map(item => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === '/'}
                                id={`nav-${item.label.toLowerCase().replace(/[\s/]+/g, '-')}`}
                                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                                aria-label={item.label}
                                title={collapsed ? item.label : undefined}
                                style={collapsed ? { justifyContent: 'center', padding: '0.6rem' } : undefined}
                            >
                                <item.icon className="nav-item-icon" size={16} />
                                {!collapsed && <span>{item.label}</span>}
                            </NavLink>
                        ))}
                    </div>
                ))}
            </nav>

            {/* Footer — theme toggle + collapse toggle */}
            <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <button
                    id="theme-toggle-btn"
                    className="btn btn-ghost"
                    style={{ width: '100%', justifyContent: collapsed ? 'center' : 'flex-start', fontSize: '0.82rem' }}
                    onClick={onToggleTheme}
                    aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                >
                    <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
                    {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
                </button>
                <button
                    className="btn btn-ghost"
                    style={{ width: '100%', justifyContent: collapsed ? 'center' : 'flex-start', fontSize: '0.82rem' }}
                    onClick={onToggleCollapse}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> <span>Collapse</span></>}
                </button>
            </div>
        </aside>
    )
}
