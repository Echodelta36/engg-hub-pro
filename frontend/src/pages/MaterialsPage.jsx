import { useState, useEffect, useMemo } from 'react'
import { Search, RefreshCw, Plus, ExternalLink } from 'lucide-react'
import { getMaterials, parseApiError } from '../services/api'
import { useUnitStore, convertFromSI } from '../store/unitStore'
import { useDimensionStore } from '../store/dimensionStore'
import CompactParameterHeader from '../components/common/CompactParameterHeader'
import toast from 'react-hot-toast'

// -----------------------------------------------------------------------
// Unit-aware display helpers (Using Multi-Scale Engine via Store)
// -----------------------------------------------------------------------

const PROPERTY_CATEGORIES = {
    density: { cat: 'density', decimals: 0 },
    youngs: { key: 'youngs_modulus', cat: 'pressure', decimals: 1 },
    yield: { key: 'yield_strength', cat: 'pressure', decimals: 0 },
    uts: { key: 'ultimate_tensile_strength', cat: 'pressure', decimals: 0 },
    shear: { key: 'shear_modulus', cat: 'pressure', decimals: 1 },
    thermalExp: { key: 'thermal_expansion', cat: 'thermal_expansion', decimals: 2 },
    thermalCond: { key: 'thermal_conductivity', cat: 'thermal_conductivity', decimals: 1 },
}

function formatProp(value, cat, decimals, resolveUnit) {
    if (value == null) return '—'
    const unit = resolveUnit(cat)
    const converted = convertFromSI(value, cat, unit)
    return `${converted.toFixed(decimals)} ${unit}`
}

function formatPropRaw(value, cat, decimals, resolveUnit) {
    if (value == null) return '—'
    const unit = resolveUnit(cat)
    const converted = convertFromSI(value, cat, unit)
    return converted.toFixed(decimals) // No unit label, just the raw string
}

function useMaterialDisplay(material, resolveUnit) {
    if (!material) return {}
    return {
        density: formatProp(material.density, PROPERTY_CATEGORIES.density.cat, PROPERTY_CATEGORIES.density.decimals, resolveUnit),
        youngs: formatProp(material.youngs_modulus, PROPERTY_CATEGORIES.youngs.cat, PROPERTY_CATEGORIES.youngs.decimals, resolveUnit),
        yield: formatProp(material.yield_strength, PROPERTY_CATEGORIES.yield.cat, PROPERTY_CATEGORIES.yield.decimals, resolveUnit),
        uts: formatProp(material.ultimate_tensile_strength, PROPERTY_CATEGORIES.uts.cat, PROPERTY_CATEGORIES.uts.decimals, resolveUnit),
        shear: formatProp(material.shear_modulus, PROPERTY_CATEGORIES.shear.cat, PROPERTY_CATEGORIES.shear.decimals, resolveUnit),
        thermalExp: formatProp(material.thermal_expansion, PROPERTY_CATEGORIES.thermalExp.cat, PROPERTY_CATEGORIES.thermalExp.decimals, resolveUnit),
        thermalCond: formatProp(material.thermal_conductivity, PROPERTY_CATEGORIES.thermalCond.cat, PROPERTY_CATEGORIES.thermalCond.decimals, resolveUnit),
        poisson: material.poissons_ratio?.toFixed(3) || '—',
    }
}

// -----------------------------------------------------------------------
// Badge helper
// -----------------------------------------------------------------------
const BADGE_MAP = {
    Steel: 'badge-steel',
    Aluminium: 'badge-aluminium',
    'Carbon Fibre': 'badge-carbon-fibre',
    Plastic: 'badge-plastic',
}

function CategoryBadge({ category }) {
    return (
        <span className={`category-badge ${BADGE_MAP[category] || 'badge-default'}`}>
            {category}
        </span>
    )
}

// -----------------------------------------------------------------------
// Compact detail panel
// -----------------------------------------------------------------------
function DetailPanel({ material, resolveUnit, onClose }) {
    const d = useMaterialDisplay(material, resolveUnit)
    const fields = [
        { label: 'Density', value: d.density },
        { label: "Young's Modulus", value: d.youngs },
        { label: 'Yield Strength', value: d.yield },
        { label: 'UTS', value: d.uts },
        { label: "Poisson's Ratio", value: d.poisson },
        { label: 'Shear Modulus', value: d.shear },
        { label: 'Therm. Expansion', value: d.thermalExp },
        { label: 'Therm. Conductivity', value: d.thermalCond },
        { label: 'Standard', value: material.standard || '—' },
    ]

    return (
        <div className="glass-card" style={{ marginTop: '1.25rem', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{material.name}</h2>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {material.description || 'No description.'}
                    </p>
                </div>
                <button className="btn btn-ghost" style={{ padding: '0.25rem 0.5rem' }} onClick={onClose} aria-label="Close detail panel">✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.75rem' }}>
                {fields.map(({ label, value }) => (
                    <div key={label} className="glass-card" style={{ padding: '0.75rem' }}>
                        <div className="metric-label">{label}</div>
                        <div className="mono" style={{ marginTop: '0.3rem', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{value}</div>
                    </div>
                ))}
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------
// Main page
// -----------------------------------------------------------------------
const CATEGORIES = ['All', 'Steel', 'Aluminium', 'Carbon Fibre', 'Plastic']

function MaterialRow({ m, tableUnits, setSelected }) {
    // Convert to Strict Decimal Notation (e.g., 250,000,000.000)
    const convert = (val_si, unitName) => {
        if (val_si == null) return '—'
        const unit = tableUnits[unitName]

        // Safely fallback if unit map is not ready
        let displayVal = val_si
        if (unit) {
            displayVal = val_si / unit.multiplier_to_si
        }

        const num = parseFloat(displayVal)
        if (isNaN(num)) {
            const fallback = parseFloat(val_si)
            return isNaN(fallback) ? '—' : fallback.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
        }

        return num.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    }

    const dm = useMemo(() => ({
        density: convert(m?.density, 'Density'),
        youngs: convert(m?.youngs_modulus, 'E_Modulus'),
        yield: convert(m?.yield_strength, 'Yield'),
        uts: convert(m?.ultimate_tensile_strength, 'UTS'),
    }), [m, tableUnits])

    return (
        <tr id={`material-row-${m?.id}`} style={{ cursor: 'pointer' }} onClick={() => {
            console.log("Selected Material Data:", m)
            toast.success(`Selected ${m?.name} (Data logged to console)`)
        }}>
            <td style={{ fontWeight: 600 }}>{m?.name || 'Unknown'}</td>
            <td><CategoryBadge category={m?.category} /></td>
            <td className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{m?.grade || '—'}</td>
            <td className="mono" style={{ fontSize: '0.85rem' }}>{dm.density}</td>
            <td className="mono" style={{ fontSize: '0.85rem' }}>{dm.youngs}</td>
            <td className="mono" style={{ fontSize: '0.85rem' }}>{dm.yield}</td>
            <td className="mono" style={{ fontSize: '0.85rem' }}>{dm.uts}</td>
            <td className="mono" style={{ fontSize: '0.85rem' }}>{m?.poissons_ratio?.toFixed(3) || '—'}</td>
            <td>
                <button
                    id={`material-detail-btn-${m?.id}`}
                    className="btn btn-ghost"
                    style={{ padding: '0.25rem 0.5rem' }}
                    onClick={e => { e.stopPropagation(); setSelected(m) }}
                    aria-label={`View details for ${m?.name}`}
                >
                    <ExternalLink size={13} />
                </button>
            </td>
        </tr>
    )
}

export default function MaterialsPage() {
    const system = useUnitStore(s => s?.system) || 'metric'   // 'metric' | 'imperial' — reactive
    const resolveUnit = useUnitStore(s => s.resolveUnit)
    const dimStore = useDimensionStore()

    const [materials, setMaterials] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [search, setSearch] = useState('')
    const [activeCategory, setActiveCategory] = useState('All')
    const [selected, setSelected] = useState(null)

    // Track the active unit object for each column so the rows can independently scale
    const [tableUnits, setTableUnits] = useState({
        Density: null,
        E_Modulus: null,
        Yield: null,
        UTS: null
    })

    // Helper: When a ParameterInput changes its unit, we don't care about its *value* (it's null),
    // we only care about intercepting its *selected unit* symbol. We can do this by wrapping ParameterInput's
    // internal `onChange` callback, but the component currently only outputs `onChange(val)`. 
    // To cleanly sync units, we will modify ParameterInput to also emit the unit object, 
    // or we can build a specialized TableHeader component. For now, let's extract the default units.

    useEffect(() => {
        const densDim = dimStore.dimensionMap['Density']
        const pressDim = dimStore.dimensionMap['Pressure']

        // Only set default table units if the dimensions exist and are loaded
        if (densDim && pressDim && !tableUnits.Density) {
            setTableUnits(prev => ({
                ...prev,
                Density: densDim.units.find(u => u.is_base_si),
                E_Modulus: pressDim.units.find(u => u.is_base_si),
                Yield: pressDim.units.find(u => u.is_base_si),
                UTS: pressDim.units.find(u => u.is_base_si),
            }))
        }
    }, [dimStore.dimensionMap])

    const load = async () => {
        setLoading(true)
        setError(null)
        try {
            const params = {}
            if (search.trim()) params.search = search.trim()
            if (activeCategory !== 'All') params.category = activeCategory
            const data = await getMaterials(params)
            setMaterials(data || [])
        } catch (err) {
            const { message } = parseApiError(err)
            setError(message || 'Failed to load materials')
            toast.error(message || 'Failed to load materials')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const t = setTimeout(load, 300)
        return () => clearTimeout(t)
    }, [search, activeCategory])

    return (
        <div>
            {/* Header */}
            <div className="page-header">
                <h1 className="page-title">Material Data Sheets</h1>
                <p className="page-subtitle">
                    Reference library · Displaying in&nbsp;
                    <span className="mono" style={{ color: 'var(--color-accent)', fontSize: '0.82rem' }}>
                        {system === 'metric' ? 'SI Metric' : 'Imperial (US)'}
                    </span>
                    &nbsp;· Switch in sidebar
                </p>
            </div>

            {/* Toolbar */}
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
                    <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <input
                        id="material-search-input"
                        type="text"
                        placeholder="Search name, grade, category…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        aria-label="Search materials"
                    />
                </div>
                <button id="material-refresh-btn" className="btn btn-ghost" onClick={load} disabled={loading} aria-label="Refresh">
                    <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                    Refresh
                </button>
                <button id="material-add-btn" className="btn btn-primary" aria-label="Add material">
                    <Plus size={14} /> Add Material
                </button>
            </div>

            {/* Category pills */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                {CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        id={`filter-${cat.toLowerCase().replace(' ', '-')}`}
                        className="btn btn-ghost"
                        style={{
                            padding: '0.3rem 0.9rem', fontSize: '0.78rem', fontWeight: 600,
                            background: activeCategory === cat ? 'var(--color-accent-glow)' : undefined,
                            borderColor: activeCategory === cat ? 'var(--border-active)' : undefined,
                            color: activeCategory === cat ? 'var(--color-accent)' : undefined,
                        }}
                        onClick={() => setActiveCategory(cat)}
                        aria-pressed={activeCategory === cat}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Global Registry Loading Guard */}
            {(dimStore.loading || dimStore.dimensions.length === 0) ? (
                <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <RefreshCw size={32} style={{ animation: 'spin 1.5s linear infinite', color: 'var(--color-accent)', margin: '0 auto 1rem' }} />
                    <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Loading Parameter Registry...</h3>
                    <p>Establishing multi-scale dimension environment.</p>
                </div>
            ) : (
                /* Table */
                <div className="glass-card" style={{ overflow: 'hidden' }}>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table" aria-label="Materials table">
                            <thead>
                                <tr>
                                    <th style={{ verticalAlign: 'bottom', paddingBottom: '0.75rem' }}>Material</th>
                                    <th style={{ verticalAlign: 'bottom', paddingBottom: '0.75rem' }}>Category</th>
                                    <th style={{ verticalAlign: 'bottom', paddingBottom: '0.75rem' }}>Grade</th>
                                    <th>
                                        <CompactParameterHeader
                                            dimension="Density"
                                            label="Density"
                                            selectedUnit={tableUnits.Density}
                                            onUnitChange={(u) => setTableUnits(p => ({ ...p, Density: u }))}
                                        />
                                    </th>
                                    <th>
                                        <CompactParameterHeader
                                            dimension="Pressure"
                                            label="E (Modulus)"
                                            selectedUnit={tableUnits.E_Modulus}
                                            onUnitChange={(u) => setTableUnits(p => ({ ...p, E_Modulus: u }))}
                                        />
                                    </th>
                                    <th>
                                        <CompactParameterHeader
                                            dimension="Pressure"
                                            label="Yield"
                                            selectedUnit={tableUnits.Yield}
                                            onUnitChange={(u) => setTableUnits(p => ({ ...p, Yield: u }))}
                                        />
                                    </th>
                                    <th>
                                        <CompactParameterHeader
                                            dimension="Pressure"
                                            label="UTS"
                                            selectedUnit={tableUnits.UTS}
                                            onUnitChange={(u) => setTableUnits(p => ({ ...p, UTS: u }))}
                                        />
                                    </th>
                                    <th style={{ verticalAlign: 'bottom', paddingBottom: '0.75rem' }}>Poisson's Ratio (ν)</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                                            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem', color: 'var(--color-accent)' }} />
                                            <div>Loading materials...</div>
                                        </td>
                                    </tr>
                                ) : error ? (
                                    <tr>
                                        <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-danger)' }}>
                                            <div style={{ marginBottom: '1rem', fontWeight: 600 }}>Error Loading Materials</div>
                                            <div style={{ fontSize: '0.9rem' }}>{error}</div>
                                            <button className="btn btn-ghost" style={{ marginTop: '1rem' }} onClick={load}>Try Again</button>
                                        </td>
                                    </tr>
                                ) : materials?.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                                            <div style={{ marginBottom: '0.5rem', fontWeight: 600 }}>No materials found.</div>
                                            <div style={{ fontSize: '0.9rem' }}>Run <code>python seed_data.py</code> in the backend to populate the database.</div>
                                        </td>
                                    </tr>
                                ) : materials.map(m => (
                                    <MaterialRow key={m?.id} m={m} tableUnits={tableUnits} setSelected={setSelected} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selected && (
                <DetailPanel material={selected} resolveUnit={resolveUnit} onClose={() => setSelected(null)} />
            )}
        </div>
    )
}
