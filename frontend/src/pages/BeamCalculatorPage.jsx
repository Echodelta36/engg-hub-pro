import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import {
    Calculator, Plus, Trash2, Play, RefreshCw,
    ChevronDown, ChevronUp, AlertTriangle, Info,
} from 'lucide-react'
import { solveBeam, parseApiError } from '../services/api'
import toast from 'react-hot-toast'

// -----------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------
const SUPPORT_TYPES = [
    { value: 'fixed', label: 'Fixed', icon: '▐' },
    { value: 'pinned', label: 'Pinned', icon: '△' },
    { value: 'roller_y', label: 'Roller (Y)', icon: '○' },
    { value: 'roller_x', label: 'Roller (X)', icon: '◁' },
]

const LOAD_TYPES = [
    { value: 'point', label: 'Point Load' },
    { value: 'distributed', label: 'Distributed (UDL / Trapezoidal)' },
]

const MATERIAL_PRESETS = [
    { label: 'Steel (E = 200 GPa)', E: 200e9 },
    { label: 'Aluminium 6061 (E = 68.9 GPa)', E: 68.9e9 },
    { label: 'Aluminium 7075 (E = 71.7 GPa)', E: 71.7e9 },
    { label: 'Stainless Steel 304 (E = 193 GPa)', E: 193e9 },
    { label: 'Brass (E = 97 GPa)', E: 97e9 },
    { label: 'Custom', E: null },
]

const CROSS_SECTIONS = [
    { value: 'rectangular', label: 'Rectangular (b × h)' },
    { value: 'circular', label: 'Circular (d)' },
    { value: 'custom', label: 'Custom I value' },
]

// -----------------------------------------------------------------------
// Utility: compute I (m⁴) from cross-section params (input in mm)
// -----------------------------------------------------------------------
function computeI(sectionType, params) {
    if (sectionType === 'rectangular') {
        const b = (params.b || 0) / 1000 // mm → m
        const h = (params.h || 0) / 1000
        return (b * Math.pow(h, 3)) / 12
    }
    if (sectionType === 'circular') {
        const d = (params.d || 0) / 1000
        return (Math.PI * Math.pow(d, 4)) / 64
    }
    return params.I_custom || 8.333e-6
}

function computeA(sectionType, params) {
    if (sectionType === 'rectangular') {
        const b = (params.b || 0) / 1000
        const h = (params.h || 0) / 1000
        return b * h
    }
    if (sectionType === 'circular') {
        const d = (params.d || 0) / 1000
        return (Math.PI * Math.pow(d, 2)) / 4
    }
    return 0.01
}

// -----------------------------------------------------------------------
// Mini SVG Chart component for SFD / BMD / Deflection
// -----------------------------------------------------------------------
function DiagramChart({ title, xData, yData, yLabel, color, unit }) {
    const svgRef = useRef(null)
    const [tooltip, setTooltip] = useState(null)

    if (!xData?.length || !yData?.length) return null

    const width = 700, height = 200, pad = { t: 10, r: 20, b: 35, l: 55 }
    const pw = width - pad.l - pad.r
    const ph = height - pad.t - pad.b

    const xMin = Math.min(...xData), xMax = Math.max(...xData)
    const yMin = Math.min(...yData, 0), yMax = Math.max(...yData, 0)
    const yRange = yMax - yMin || 1

    const toX = x => pad.l + ((x - xMin) / (xMax - xMin || 1)) * pw
    const toY = y => pad.t + ph - ((y - yMin) / yRange) * ph

    const pathD = xData.map((x, i) => `${i === 0 ? 'M' : 'L'}${toX(x).toFixed(2)},${toY(yData[i]).toFixed(2)}`).join(' ')
    const fillD = pathD + ` L${toX(xData[xData.length - 1]).toFixed(2)},${toY(0).toFixed(2)} L${toX(xData[0]).toFixed(2)},${toY(0).toFixed(2)} Z`

    // Y-axis ticks
    const yTicks = []
    const nTicks = 5
    for (let i = 0; i <= nTicks; i++) {
        const val = yMin + (yRange * i) / nTicks
        yTicks.push(val)
    }

    // X-axis ticks
    const xTicks = []
    const nXTicks = 6
    for (let i = 0; i <= nXTicks; i++) {
        const val = xMin + ((xMax - xMin) * i) / nXTicks
        xTicks.push(val)
    }

    const handleMouseMove = (e) => {
        const rect = svgRef.current.getBoundingClientRect()
        const mx = e.clientX - rect.left
        const dataX = xMin + ((mx - pad.l) / pw) * (xMax - xMin)
        // find closest index
        let closest = 0
        let minDist = Infinity
        for (let i = 0; i < xData.length; i++) {
            const dist = Math.abs(xData[i] - dataX)
            if (dist < minDist) { minDist = dist; closest = i }
        }
        setTooltip({ x: toX(xData[closest]), y: toY(yData[closest]), valX: xData[closest], valY: yData[closest] })
    }

    return (
        <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {title}
            </div>
            <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}
                onMouseMove={handleMouseMove} onMouseLeave={() => setTooltip(null)}
            >
                {/* Fill */}
                <path d={fillD} fill={color} opacity={0.12} />
                {/* Zero line */}
                <line x1={pad.l} y1={toY(0)} x2={width - pad.r} y2={toY(0)} stroke="var(--text-muted)" strokeWidth={0.8} strokeDasharray="4 2" />
                {/* Curve */}
                <path d={pathD} fill="none" stroke={color} strokeWidth={2} />

                {/* Y axis ticks */}
                {yTicks.map((v, i) => (
                    <g key={`yt-${i}`}>
                        <line x1={pad.l - 4} y1={toY(v)} x2={pad.l} y2={toY(v)} stroke="var(--text-muted)" strokeWidth={0.5} />
                        <text x={pad.l - 8} y={toY(v) + 3} textAnchor="end" fontSize="8" fill="var(--text-muted)" fontFamily="Roboto Mono, monospace">
                            {Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(2)}
                        </text>
                    </g>
                ))}
                {/* X axis ticks */}
                {xTicks.map((v, i) => (
                    <g key={`xt-${i}`}>
                        <line x1={toX(v)} y1={height - pad.b} x2={toX(v)} y2={height - pad.b + 4} stroke="var(--text-muted)" strokeWidth={0.5} />
                        <text x={toX(v)} y={height - pad.b + 15} textAnchor="middle" fontSize="8" fill="var(--text-muted)" fontFamily="Roboto Mono, monospace">
                            {v.toFixed(2)}
                        </text>
                    </g>
                ))}
                {/* Axis labels */}
                <text x={pad.l + pw / 2} y={height - 3} textAnchor="middle" fontSize="9" fill="var(--text-secondary)">Position (m)</text>
                <text transform={`rotate(-90, 12, ${pad.t + ph / 2})`} x={12} y={pad.t + ph / 2} textAnchor="middle" fontSize="9" fill="var(--text-secondary)">{yLabel}</text>

                {/* Tooltip crosshair */}
                {tooltip && (
                    <>
                        <line x1={tooltip.x} y1={pad.t} x2={tooltip.x} y2={height - pad.b} stroke={color} strokeWidth={0.8} strokeDasharray="3 2" />
                        <circle cx={tooltip.x} cy={tooltip.y} r={3.5} fill={color} stroke="var(--bg-primary)" strokeWidth={1.5} />
                    </>
                )}
            </svg>
            {/* Tooltip text */}
            {tooltip && (
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    x = <span style={{ color: 'var(--text-primary)' }}>{tooltip.valX.toFixed(4)} m</span>
                    &ensp;|&ensp; {yLabel} = <span style={{ color }}>{tooltip.valY.toFixed(4)} {unit}</span>
                </div>
            )}
        </div>
    )
}

// -----------------------------------------------------------------------
// Beam Schematic SVG
// -----------------------------------------------------------------------
function BeamSchematic({ length, supports, pointLoads, distLoads }) {
    if (!length || length <= 0) return null
    const width = 700, height = 100, pad = { l: 50, r: 30, t: 30, b: 30 }
    const pw = width - pad.l - pad.r
    const cy = height / 2

    const toX = x => pad.l + (x / length) * pw
    const arrowLen = 22

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', marginBottom: '0.5rem' }}>
            {/* Beam line */}
            <line x1={toX(0)} y1={cy} x2={toX(length)} y2={cy} stroke="var(--text-primary)" strokeWidth={3} strokeLinecap="round" />

            {/* Supports */}
            {supports.map((s, i) => {
                const sx = toX(s.x_position)
                if (s.support_type === 'fixed') {
                    return <g key={`s${i}`}>
                        <rect x={sx - 6} y={cy - 14} width={12} height={28} fill="var(--color-accent)" opacity={0.7} rx={2} />
                        <line x1={sx} y1={cy - 14} x2={sx} y2={cy + 14} stroke="var(--color-accent)" strokeWidth={2} />
                    </g>
                }
                if (s.support_type === 'pinned') {
                    return <polygon key={`s${i}`} points={`${sx},${cy + 2} ${sx - 8},${cy + 18} ${sx + 8},${cy + 18}`} fill="var(--color-accent)" opacity={0.8} />
                }
                if (s.support_type === 'roller_y') {
                    return <g key={`s${i}`}>
                        <polygon points={`${sx},${cy + 2} ${sx - 8},${cy + 16} ${sx + 8},${cy + 16}`} fill="none" stroke="var(--color-accent)" strokeWidth={1.5} />
                        <circle cx={sx} cy={cy + 20} r={3.5} fill="var(--color-accent)" opacity={0.7} />
                    </g>
                }
                return <g key={`s${i}`}>
                    <polygon points={`${sx - 2},${cy} ${sx - 14},${cy - 8} ${sx - 14},${cy + 8}`} fill="none" stroke="var(--color-accent)" strokeWidth={1.5} />
                    <circle cx={sx - 17} cy={cy} r={3} fill="var(--color-accent)" opacity={0.7} />
                </g>
            })}

            {/* Point loads */}
            {pointLoads.map((pl, i) => {
                const px = toX(pl.x_position)
                const dir = pl.force >= 0 ? -1 : 1 // positive = upward
                return <g key={`pl${i}`}>
                    <line x1={px} y1={cy + dir * 2} x2={px} y2={cy + dir * arrowLen} stroke="#ef4444" strokeWidth={2} />
                    <polygon points={`${px},${cy + dir * 2} ${px - 4},${cy + dir * 10} ${px + 4},${cy + dir * 10}`} fill="#ef4444" />
                    <text x={px} y={cy + dir * (arrowLen + 10)} textAnchor="middle" fontSize="8" fill="#ef4444" fontFamily="Roboto Mono, monospace">
                        {Math.abs(pl.force).toFixed(0)}N
                    </text>
                </g>
            })}

            {/* Distributed loads (simplified visual) */}
            {distLoads.map((dl, i) => {
                const x0 = toX(dl.x_start), x1 = toX(dl.x_end)
                return <g key={`dl${i}`}>
                    <rect x={x0} y={cy - 18} width={x1 - x0} height={16} fill="#f59e0b" opacity={0.2} stroke="#f59e0b" strokeWidth={1} rx={2} />
                    {/* Small arrows */}
                    {[0, 0.25, 0.5, 0.75, 1].map(f => {
                        const ax = x0 + (x1 - x0) * f
                        return <line key={f} x1={ax} y1={cy - 2} x2={ax} y2={cy - 14} stroke="#f59e0b" strokeWidth={1.2} markerEnd="none" />
                    })}
                    <text x={(x0 + x1) / 2} y={cy - 22} textAnchor="middle" fontSize="7" fill="#f59e0b" fontFamily="Roboto Mono, monospace">
                        {Math.abs(dl.w_start).toFixed(0)} N/m
                    </text>
                </g>
            })}

            {/* Length label */}
            <text x={toX(length / 2)} y={cy + 35} textAnchor="middle" fontSize="9" fill="var(--text-muted)" fontFamily="Roboto Mono, monospace">
                L = {length.toFixed(2)} m
            </text>
        </svg>
    )
}


// -----------------------------------------------------------------------
// Main Page
// -----------------------------------------------------------------------
export default function BeamCalculatorPage() {
    // -- Beam params --
    const [beamLength, setBeamLength] = useState(5) // metres
    const [materialPreset, setMaterialPreset] = useState(0) // index into MATERIAL_PRESETS
    const [customE, setCustomE] = useState(200) // GPa, for custom
    const [sectionType, setSectionType] = useState('rectangular')
    const [sectionParams, setSectionParams] = useState({ b: 100, h: 50, d: 50, I_custom: 8.333e-6 })

    // -- Supports --
    const [supports, setSupports] = useState([
        { x_position: 0, support_type: 'pinned' },
        { x_position: 5, support_type: 'roller_y' },
    ])

    // -- Point Loads --
    const [pointLoads, setPointLoads] = useState([
        { x_position: 2.5, force: -10000, angle: 90 },
    ])

    // -- Distributed Loads --
    const [distLoads, setDistLoads] = useState([])

    // -- Results --
    const [results, setResults] = useState(null)
    const [solving, setSolving] = useState(false)
    const [error, setError] = useState(null)

    // -- Collapsed sections --
    const [showAdvanced, setShowAdvanced] = useState(false)

    // -- Derived --
    const E_Pa = materialPreset < MATERIAL_PRESETS.length - 1
        ? MATERIAL_PRESETS[materialPreset].E
        : (customE || 200) * 1e9

    const I_m4 = useMemo(() => computeI(sectionType, sectionParams), [sectionType, sectionParams])
    const A_m2 = useMemo(() => computeA(sectionType, sectionParams), [sectionType, sectionParams])

    // -- Helpers --
    const addSupport = () => setSupports(prev => [...prev, { x_position: beamLength / 2, support_type: 'pinned' }])
    const removeSupport = i => setSupports(prev => prev.filter((_, idx) => idx !== i))
    const updateSupport = (i, field, val) => setSupports(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: val } : s))

    const addPointLoad = () => setPointLoads(prev => [...prev, { x_position: beamLength / 2, force: -1000, angle: 90 }])
    const removePointLoad = i => setPointLoads(prev => prev.filter((_, idx) => idx !== i))
    const updatePointLoad = (i, field, val) => setPointLoads(prev => prev.map((pl, idx) => idx === i ? { ...pl, [field]: val } : pl))

    const addDistLoad = () => setDistLoads(prev => [...prev, { x_start: 0, x_end: beamLength, w_start: -500, w_end: -500, angle: 90 }])
    const removeDistLoad = i => setDistLoads(prev => prev.filter((_, idx) => idx !== i))
    const updateDistLoad = (i, field, val) => setDistLoads(prev => prev.map((dl, idx) => idx === i ? { ...dl, [field]: val } : dl))

    // -- Solve --
    const handleSolve = useCallback(async () => {
        setError(null)
        setSolving(true)
        try {
            const payload = {
                length: beamLength,
                length_unit: 'm',
                supports: supports.map(s => ({ x_position: s.x_position, x_unit: 'm', support_type: s.support_type })),
                point_loads: pointLoads.map(pl => ({ x_position: pl.x_position, x_unit: 'm', force: pl.force, force_unit: 'N', angle: pl.angle })),
                distributed_loads: distLoads.map(dl => ({
                    x_start: dl.x_start, x_end: dl.x_end, position_unit: 'm',
                    w_start: dl.w_start, w_end: dl.w_end, load_unit: 'N/m', angle: dl.angle,
                })),
                properties: { E: E_Pa, I: I_m4, A: A_m2 },
                result_unit: 'mm',
            }
            const data = await solveBeam(payload)
            setResults(data)
            toast.success('Beam analysis complete!')
        } catch (err) {
            const { message } = parseApiError(err)
            setError(message)
            toast.error(message || 'Analysis failed')
        } finally {
            setSolving(false)
        }
    }, [beamLength, supports, pointLoads, distLoads, E_Pa, I_m4, A_m2])

    // Input style helpers
    const inputStyle = { width: '100%', padding: '0.4rem 0.5rem', background: 'var(--glass-bg)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: '0.82rem', fontFamily: 'Roboto Mono, monospace' }
    const selectStyle = { ...inputStyle, cursor: 'pointer', appearance: 'none' }
    const labelStyle = { fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.2rem', display: 'block', letterSpacing: '0.04em' }
    const rowStyle = { display: 'flex', gap: '0.5rem', alignItems: 'flex-end', marginBottom: '0.5rem', flexWrap: 'wrap' }

    return (
        <div>
            {/* Header */}
            <div className="page-header">
                <h1 className="page-title">Beam Analysis Calculator</h1>
                <p className="page-subtitle">
                    Indeterminate beam solver · Powered by&nbsp;
                    <span className="mono" style={{ color: 'var(--color-accent)', fontSize: '0.82rem' }}>indeterminatebeam</span>
                    &nbsp;Python engine
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '1.25rem', alignItems: 'start' }}>
                {/* ==================== LEFT: INPUT PANEL ==================== */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* --- Beam Properties --- */}
                    <div className="glass-card" style={{ padding: '1rem' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                            Beam Properties
                        </div>
                        <div style={rowStyle}>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>Length (m)</label>
                                <input id="beam-length-input" type="number" step="0.1" min="0.01" value={beamLength}
                                    onChange={e => setBeamLength(parseFloat(e.target.value) || 0)} style={inputStyle} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>Material</label>
                                <select id="beam-material-select" value={materialPreset} onChange={e => setMaterialPreset(parseInt(e.target.value))} style={selectStyle}>
                                    {MATERIAL_PRESETS.map((m, i) => (
                                        <option key={i} value={i}>{m.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        {materialPreset === MATERIAL_PRESETS.length - 1 && (
                            <div style={rowStyle}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>Custom E (GPa)</label>
                                    <input type="number" step="0.1" value={customE}
                                        onChange={e => setCustomE(parseFloat(e.target.value) || 0)} style={inputStyle} />
                                </div>
                            </div>
                        )}
                        <div style={rowStyle}>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>Cross-Section</label>
                                <select id="beam-section-select" value={sectionType} onChange={e => setSectionType(e.target.value)} style={selectStyle}>
                                    {CROSS_SECTIONS.map(cs => (
                                        <option key={cs.value} value={cs.value}>{cs.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        {sectionType === 'rectangular' && (
                            <div style={rowStyle}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>b – Width (mm)</label>
                                    <input type="number" step="1" value={sectionParams.b}
                                        onChange={e => setSectionParams(p => ({ ...p, b: parseFloat(e.target.value) || 0 }))} style={inputStyle} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>h – Height (mm)</label>
                                    <input type="number" step="1" value={sectionParams.h}
                                        onChange={e => setSectionParams(p => ({ ...p, h: parseFloat(e.target.value) || 0 }))} style={inputStyle} />
                                </div>
                            </div>
                        )}
                        {sectionType === 'circular' && (
                            <div style={rowStyle}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>d – Diameter (mm)</label>
                                    <input type="number" step="1" value={sectionParams.d}
                                        onChange={e => setSectionParams(p => ({ ...p, d: parseFloat(e.target.value) || 0 }))} style={inputStyle} />
                                </div>
                            </div>
                        )}
                        {sectionType === 'custom' && (
                            <div style={rowStyle}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>I (m⁴)</label>
                                    <input type="number" step="1e-8" value={sectionParams.I_custom}
                                        onChange={e => setSectionParams(p => ({ ...p, I_custom: parseFloat(e.target.value) || 0 }))} style={inputStyle} />
                                </div>
                            </div>
                        )}
                        {/* Computed values */}
                        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                E = {(E_Pa / 1e9).toFixed(1)} GPa
                            </div>
                            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                I = {I_m4.toExponential(3)} m⁴
                            </div>
                            <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                A = {(A_m2 * 1e6).toFixed(1)} mm²
                            </div>
                        </div>
                    </div>

                    {/* --- Supports --- */}
                    <div className="glass-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                                Supports ({supports.length})
                            </div>
                            <button id="add-support-btn" className="btn btn-ghost" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={addSupport}>
                                <Plus size={12} /> Add
                            </button>
                        </div>
                        {supports.map((s, i) => (
                            <div key={i} style={{ ...rowStyle, background: 'var(--glass-bg)', borderRadius: 6, padding: '0.4rem', border: '1px solid var(--border)' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>Position (m)</label>
                                    <input type="number" step="0.1" value={s.x_position}
                                        onChange={e => updateSupport(i, 'x_position', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>Type</label>
                                    <select value={s.support_type} onChange={e => updateSupport(i, 'support_type', e.target.value)} style={selectStyle}>
                                        {SUPPORT_TYPES.map(st => (
                                            <option key={st.value} value={st.value}>{st.icon} {st.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }} onClick={() => removeSupport(i)} aria-label="Remove support">
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* --- Point Loads --- */}
                    <div className="glass-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                                Point Loads ({pointLoads.length})
                            </div>
                            <button id="add-point-load-btn" className="btn btn-ghost" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={addPointLoad}>
                                <Plus size={12} /> Add
                            </button>
                        </div>
                        {pointLoads.map((pl, i) => (
                            <div key={i} style={{ ...rowStyle, background: 'var(--glass-bg)', borderRadius: 6, padding: '0.4rem', border: '1px solid var(--border)' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>x (m)</label>
                                    <input type="number" step="0.1" value={pl.x_position}
                                        onChange={e => updatePointLoad(i, 'x_position', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={labelStyle}>Force (N)</label>
                                    <input type="number" step="100" value={pl.force}
                                        onChange={e => updatePointLoad(i, 'force', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                </div>
                                <div style={{ flex: 0.6 }}>
                                    <label style={labelStyle}>Angle (°)</label>
                                    <input type="number" step="1" value={pl.angle}
                                        onChange={e => updatePointLoad(i, 'angle', parseFloat(e.target.value) || 90)} style={inputStyle} />
                                </div>
                                <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }} onClick={() => removePointLoad(i)} aria-label="Remove load">
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                            <Info size={10} style={{ verticalAlign: 'middle' }} /> Negative force = downward. Angle 90° = vertical.
                        </div>
                    </div>

                    {/* --- Distributed Loads (collapsible) --- */}
                    <div className="glass-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: distLoads.length > 0 ? '0.5rem' : 0 }}>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                                Distributed Loads ({distLoads.length})
                            </div>
                            <button id="add-dist-load-btn" className="btn btn-ghost" style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }} onClick={addDistLoad}>
                                <Plus size={12} /> Add
                            </button>
                        </div>
                        {distLoads.map((dl, i) => (
                            <div key={i} style={{ background: 'var(--glass-bg)', borderRadius: 6, padding: '0.5rem', border: '1px solid var(--border)', marginBottom: '0.4rem' }}>
                                <div style={rowStyle}>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>x_start (m)</label>
                                        <input type="number" step="0.1" value={dl.x_start}
                                            onChange={e => updateDistLoad(i, 'x_start', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>x_end (m)</label>
                                        <input type="number" step="0.1" value={dl.x_end}
                                            onChange={e => updateDistLoad(i, 'x_end', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                    </div>
                                    <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }} onClick={() => removeDistLoad(i)} aria-label="Remove">
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                                <div style={rowStyle}>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>w_start (N/m)</label>
                                        <input type="number" step="100" value={dl.w_start}
                                            onChange={e => updateDistLoad(i, 'w_start', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={labelStyle}>w_end (N/m)</label>
                                        <input type="number" step="100" value={dl.w_end}
                                            onChange={e => updateDistLoad(i, 'w_end', parseFloat(e.target.value) || 0)} style={inputStyle} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* --- Solve Button --- */}
                    <button
                        id="solve-beam-btn"
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '0.6rem', fontSize: '0.88rem', fontWeight: 700, gap: '0.5rem' }}
                        onClick={handleSolve}
                        disabled={solving}
                    >
                        {solving ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={16} />}
                        {solving ? 'Solving…' : 'Analyse Beam'}
                    </button>
                </div>

                {/* ==================== RIGHT: RESULTS PANEL ==================== */}
                <div>
                    {/* Beam Schematic */}
                    <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                            Beam Schematic
                        </div>
                        <BeamSchematic length={beamLength} supports={supports} pointLoads={pointLoads} distLoads={distLoads} />
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem', borderLeft: '3px solid var(--color-danger)' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--color-danger)', fontWeight: 600, fontSize: '0.85rem' }}>
                                <AlertTriangle size={16} /> Analysis Error
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>{error}</div>
                        </div>
                    )}

                    {/* Results */}
                    {results && (
                        <>
                            {/* Summary cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                                <div className="glass-card metric-card">
                                    <div className="metric-label">Max Shear</div>
                                    <div className="metric-value mono">{(results.max_shear / 1000).toFixed(2)}<span className="metric-unit">kN</span></div>
                                </div>
                                <div className="glass-card metric-card">
                                    <div className="metric-label">Max Moment</div>
                                    <div className="metric-value mono">{(results.max_moment / 1000).toFixed(2)}<span className="metric-unit">kN·m</span></div>
                                </div>
                                <div className="glass-card metric-card">
                                    <div className="metric-label">Max Deflection</div>
                                    <div className="metric-value mono">{results.max_deflection.toFixed(3)}<span className="metric-unit">mm</span></div>
                                </div>
                            </div>

                            {/* Reactions table */}
                            {results.reactions && Object.keys(results.reactions).length > 0 && (
                                <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                                        Support Reactions
                                    </div>
                                    <table className="data-table" style={{ fontSize: '0.8rem' }}>
                                        <thead>
                                            <tr>
                                                <th>Support</th>
                                                <th>Rx (kN)</th>
                                                <th>Ry (kN)</th>
                                                <th>Mz (kN·m)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {Object.entries(results.reactions).map(([key, r]) => (
                                                <tr key={key}>
                                                    <td className="mono">{key}</td>
                                                    <td className="mono">{(r.x / 1000).toFixed(3)}</td>
                                                    <td className="mono">{(r.y / 1000).toFixed(3)}</td>
                                                    <td className="mono">{(r.m / 1000).toFixed(3)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Diagrams */}
                            <DiagramChart
                                title="Shear Force Diagram (SFD)"
                                xData={results.x} yData={results.shear_force}
                                yLabel="Shear (N)" color="#3b82f6" unit="N"
                            />
                            <DiagramChart
                                title="Bending Moment Diagram (BMD)"
                                xData={results.x} yData={results.bending_moment}
                                yLabel="Moment (N·m)" color="#8b5cf6" unit="N·m"
                            />
                            <DiagramChart
                                title="Deflection"
                                xData={results.x} yData={results.deflection}
                                yLabel="Deflection (mm)" color="#10b981" unit="mm"
                            />
                        </>
                    )}

                    {/* Empty state */}
                    {!results && !error && (
                        <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <Calculator size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                            <h3 style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '0.5rem' }}>Ready to Analyse</h3>
                            <p style={{ fontSize: '0.85rem' }}>
                                Define your beam, supports, and loads on the left, then click <strong>Analyse Beam</strong> to see the results.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
