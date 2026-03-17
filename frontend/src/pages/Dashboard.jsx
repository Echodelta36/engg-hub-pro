import { useState, useEffect } from 'react'
import { Database, Calculator, Activity, Layers, TrendingUp, Folder, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getProjects, createProject } from '../services/api'
import toast from 'react-hot-toast'

const MODULES = [
    {
        id: 'materials',
        title: 'Material Data Sheets',
        description: 'Search 100+ materials with mechanical, thermal, and process properties.',
        icon: Database,
        to: '/materials',
        color: '#3b82f6',
        tag: 'Phase 1',
    },
    {
        id: 'beam',
        title: 'Beam Analysis',
        description: 'Indeterminate beam solver with live SVG shear/moment/deflection diagrams.',
        icon: Calculator,
        to: '/calc/beam',
        color: '#8b5cf6',
        tag: 'Phase 1',
    },
    {
        id: 'sheet-metal',
        title: 'Sheet Metal',
        description: 'Bend allowance, blank length, and K-factor calculations.',
        icon: Layers,
        to: '/calc/sheet-metal',
        color: '#10b981',
        tag: 'Phase 1',
    },
    {
        id: 'ip-casing',
        title: 'IP / Casing Design',
        description: 'Bolt patterns, gasket sealing, and enclosure ingress protection.',
        icon: Activity,
        to: '/calc/ip-casing',
        color: '#f59e0b',
        tag: 'Phase 2',
    },
    {
        id: 'reports',
        title: 'Engineering Reports',
        description: 'Auto-generate PDF hand-calculation reports from any module.',
        icon: TrendingUp,
        to: '/reports',
        color: '#ef4444',
        tag: 'Phase 3',
    },
]

export default function Dashboard() {
    const navigate = useNavigate()
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchProjects = async () => {
        try {
            const data = await getProjects()
            setProjects(data)
        } catch (err) {
            toast.error("Failed to load projects.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchProjects()
    }, [])

    const handleCreateProject = async () => {
        const name = prompt("Enter a name for the new Project:")
        if (!name) return
        try {
            await createProject({ name, description: "New engineering study." })
            toast.success("Project created successfully.")
            fetchProjects()
        } catch (err) {
            toast.error("Failed to create project.")
        }
    }

    return (
        <div>
            {/* Hero */}
            <div className="page-header" style={{ marginBottom: '2.5rem' }}>
                <div
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'var(--color-accent-glow)',
                        border: '1px solid var(--border-active)',
                        borderRadius: '100px',
                        padding: '0.25rem 0.75rem',
                        marginBottom: '0.75rem',
                    }}
                >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-block' }} />
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--color-accent)', letterSpacing: '0.05em' }}>
                        V4 · Phase 1 Foundation
                    </span>
                </div>
                <h1 className="page-title" style={{ fontSize: '2rem' }}>
                    Engineering Hub Pro
                </h1>
                <p className="page-subtitle" style={{ fontSize: '0.95rem' }}>
                    Industrial-grade calculation suite · Base-SI · Python math engine · React UI
                </p>
            </div>

            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem', marginBottom: '2rem' }}>
                {[
                    { label: 'Modules', value: '5', unit: 'planned' },
                    { label: 'Phase 1', value: '3', unit: 'active' },
                    { label: 'API Endpoints', value: '5', unit: 'live' },
                    { label: 'Swagger', value: '/docs', unit: 'FastAPI' },
                ].map(({ label, value, unit }) => (
                    <div key={label} className="glass-card metric-card">
                        <div className="metric-label">{label}</div>
                        <div className="metric-value mono">
                            {value}
                            <span className="metric-unit">{unit}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Module grid */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.875rem' }}>
                <h2 style={{ fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    System Modules
                </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                {MODULES.map(mod => (
                    <Link
                        key={mod.id}
                        id={`module-card-${mod.id}`}
                        to={mod.to}
                        className="glass-card"
                        style={{ padding: '1.5rem', textDecoration: 'none', display: 'block', position: 'relative', overflow: 'hidden' }}
                        aria-label={`Open ${mod.title}`}
                    >
                        {/* Accent glow blob */}
                        <div style={{
                            position: 'absolute', top: -20, right: -20,
                            width: 80, height: 80, borderRadius: '50%',
                            background: mod.color,
                            opacity: 0.08,
                            filter: 'blur(20px)',
                        }} />

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.875rem' }}>
                            <div style={{
                                width: 40, height: 40, borderRadius: 10,
                                background: `${mod.color}20`,
                                border: `1px solid ${mod.color}30`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <mod.icon size={18} color={mod.color} />
                            </div>
                            <span style={{
                                fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.06em',
                                padding: '0.2rem 0.5rem', borderRadius: 100,
                                background: `${mod.color}18`, color: mod.color,
                            }}>
                                {mod.tag}
                            </span>
                        </div>

                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                            {mod.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                            {mod.description}
                        </div>
                    </Link>
                ))}
            </div>

            {/* Projects Dashboard */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '3rem', marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Your Projects
                </h2>
                <button className="btn btn-primary" onClick={handleCreateProject} style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                    <Plus size={14} /> New Project
                </button>
            </div>

            <div className="glass-card" style={{ overflow: 'hidden' }}>
                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading projects...</div>
                ) : projects.length === 0 ? (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <Folder size={24} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
                        <p>No projects found. Create one to start saving your studies.</p>
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Project Name</th>
                                <th>Description</th>
                                <th>Created</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {projects.map(p => (
                                <tr key={p.id}>
                                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                                    <td style={{ color: 'var(--text-secondary)' }}>{p.description || '—'}</td>
                                    <td className="mono" style={{ fontSize: '0.8rem' }}>{new Date(p.created_at).toLocaleDateString()}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button className="btn btn-ghost" style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem' }} onClick={() => navigate(`/projects/${p.id}`)}>
                                            Open
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    )
}
