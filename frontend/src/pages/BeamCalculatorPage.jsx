import { useState, useMemo, useCallback } from 'react'
import {
    Calculator, Play, RefreshCw, AlertTriangle,
    PanelLeftClose, PanelLeftOpen, RotateCcw, FlipVertical2,
} from 'lucide-react'
import { solveBeam, parseApiError } from '../services/api'
import { useBeamStore } from '../store/beamStore'
import { UNIT_CONVERSIONS } from '../store/unitStore'
import toast from 'react-hot-toast'

import { MATERIAL_PRESETS, computeI, computeA } from '../components/beam/beamConstants'
import BeamInputPanel from '../components/beam/BeamInputPanel'
import BeamSchematic from '../components/beam/BeamSchematic'
import DiagramChart from '../components/beam/DiagramChart'

/** Smart value formatter for results summary */
function fmtSummary(value, unit) {
    const a = Math.abs(value)
    if (a >= 1e6) return { num: (value / 1e6).toFixed(2), unit: `M${unit}` }
    if (a >= 1e3) return { num: (value / 1e3).toFixed(3), unit: `k${unit}` }
    return { num: value.toFixed(3), unit }
}

export default function BeamCalculatorPage() {
    const store = useBeamStore()
    const {
        beamLength, materialPreset, customE, sectionType, sectionParams,
        supports, pointLoads, momentLoads, distLoads,
        results, error, panelCollapsed, invertBMD,
        lengthUnit, forceUnit, momentUnit, distLoadUnit, deflectionUnit,
    } = store

    const [solving, setSolving] = useState(false)

    const E_Pa = materialPreset < MATERIAL_PRESETS.length - 1
        ? MATERIAL_PRESETS[materialPreset].E
        : (customE || 200) * 1e9
    const I_m4 = useMemo(() => computeI(sectionType, sectionParams), [sectionType, sectionParams])
    const A_m2 = useMemo(() => computeA(sectionType, sectionParams), [sectionType, sectionParams])

    const handleSolve = useCallback(async () => {
        store.setError(null)
        setSolving(true)
        try {
            const lf = UNIT_CONVERSIONS.length[lengthUnit] || 1
            const ff = UNIT_CONVERSIONS.force[forceUnit] || 1
            const mf = UNIT_CONVERSIONS.moment?.[momentUnit] || 1
            const df = distLoadUnit === 'kN/m' ? 1000 : 1
            const payload = {
                length: beamLength * lf,
                length_unit: 'm',
                supports: supports.map(s => ({
                    x_position: s.x_position * lf, x_unit: 'm', support_type: s.support_type,
                })),
                point_loads: pointLoads.map(pl => ({
                    x_position: pl.x_position * lf, x_unit: 'm',
                    force: pl.force * ff, force_unit: 'N', angle: pl.angle,
                })),
                moment_loads: (momentLoads || []).map(ml => ({
                    x_position: ml.x_position * lf, x_unit: 'm',
                    moment: ml.moment * mf, moment_unit: 'N·m',
                })),
                distributed_loads: distLoads.map(dl => ({
                    x_start: dl.x_start * lf, x_end: dl.x_end * lf, position_unit: 'm',
                    w_start: dl.w_start * df, w_end: dl.w_end * df, load_unit: 'N/m', angle: dl.angle,
                })),
                properties: { E: E_Pa, I: I_m4, A: A_m2 },
                result_unit: deflectionUnit,
            }
            const data = await solveBeam(payload)
            store.setResults(data)
            toast.success('Beam analysis complete!')
        } catch (err) {
            const { message } = parseApiError(err)
            store.setError(message)
            toast.error(message || 'Analysis failed')
        } finally {
            setSolving(false)
        }
    }, [beamLength, supports, pointLoads, momentLoads, distLoads, E_Pa, I_m4, A_m2, lengthUnit, forceUnit, momentUnit, distLoadUnit, deflectionUnit, store])

    // Format summary values
    const shearSummary = results ? fmtSummary(results.max_shear, 'N') : null
    const momentSummary = results ? fmtSummary(results.max_moment, 'N·m') : null

    return (
        <div>
            {/* Header — clean, no subtitle */}
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title">Beam Analysis Calculator</h1>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button
                        className={`btn ${invertBMD ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem', gap: '0.3rem' }}
                        onClick={store.toggleInvertBMD}
                        title="Invert BMD (plot on tension side)">
                        <FlipVertical2 size={14} /> {invertBMD ? 'BMD Inverted' : 'Invert BMD'}
                    </button>
                    <button className="btn btn-ghost"
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem', gap: '0.3rem' }}
                        onClick={store.clearAll} title="Clear all inputs">
                        <RotateCcw size={14} /> Clear
                    </button>
                    <button className="btn btn-ghost" style={{ padding: '0.35rem 0.5rem' }}
                        onClick={store.togglePanel}
                        title={panelCollapsed ? 'Show input panel' : 'Hide input panel'}>
                        {panelCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
                    </button>
                </div>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: panelCollapsed ? '1fr' : '380px 1fr',
                gap: '1.25rem',
                alignItems: 'start',
                overflowX: 'auto',
            }}>
                {/* LEFT: INPUT PANEL */}
                {!panelCollapsed && (
                    <div>
                        <BeamInputPanel E_Pa={E_Pa} I_m4={I_m4} A_m2={A_m2} />
                        {/* Solve Button */}
                        <button
                            className="btn beam-solve-btn"
                            style={{
                                width: '100%', padding: '0.7rem', fontSize: '0.9rem', fontWeight: 700,
                                gap: '0.5rem', marginTop: '1rem',
                                background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8,
                                cursor: solving ? 'wait' : 'pointer',
                            }}
                            onClick={handleSolve}
                            disabled={solving}>
                            {solving ? <RefreshCw size={16} className="beam-spin" /> : <Play size={16} />}
                            {solving ? 'Solving…' : 'Analyse Beam'}
                        </button>
                    </div>
                )}

                {/* RIGHT: RESULTS PANEL */}
                <div style={{ overflowX: 'auto', minWidth: 0 }}>
                    {/* 1. Results Summary — unified units */}
                    {results && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                            <div className="glass-card metric-card">
                                <div className="metric-label">Max Shear</div>
                                <div className="metric-value mono">
                                    {shearSummary.num}
                                    <span className="metric-unit">{shearSummary.unit}</span>
                                </div>
                            </div>
                            <div className="glass-card metric-card">
                                <div className="metric-label">Max Moment</div>
                                <div className="metric-value mono">
                                    {momentSummary.num}
                                    <span className="metric-unit">{momentSummary.unit}</span>
                                </div>
                            </div>
                            <div className="glass-card metric-card">
                                <div className="metric-label">Max Deflection</div>
                                <div className="metric-value mono">
                                    {results.max_deflection.toFixed(3)}
                                    <span className="metric-unit">{deflectionUnit}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 2. Beam Schematic — now shows reactions after analysis */}
                    <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                            Beam Schematic
                        </div>
                        <BeamSchematic
                            length={beamLength}
                            supports={supports}
                            pointLoads={pointLoads}
                            momentLoads={momentLoads || []}
                            distLoads={distLoads}
                            lengthUnit={lengthUnit}
                            reactions={results?.reactions || null}
                        />
                    </div>

                    {/* Collapsed panel solve button */}
                    {panelCollapsed && (
                        <button
                            className="btn beam-solve-btn"
                            style={{
                                width: '100%', padding: '0.7rem', fontSize: '0.9rem', fontWeight: 700,
                                gap: '0.5rem', marginBottom: '1rem',
                                background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8,
                                cursor: solving ? 'wait' : 'pointer',
                            }}
                            onClick={handleSolve}
                            disabled={solving}>
                            {solving ? <RefreshCw size={16} className="beam-spin" /> : <Play size={16} />}
                            {solving ? 'Solving…' : 'Analyse Beam'}
                        </button>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem', borderLeft: '3px solid var(--color-danger)' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--color-danger)', fontWeight: 600, fontSize: '0.85rem' }}>
                                <AlertTriangle size={16} /> Analysis Error
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>{error}</div>
                        </div>
                    )}

                    {/* 3. Diagram Charts */}
                    {results && (
                        <div className="glass-card" style={{ overflow: 'hidden' }}>
                            <DiagramChart
                                title="Shear Force Diagram (SFD)"
                                xData={results.x} yData={results.shear_force}
                                yLabel="Shear (N)" color="#3b82f6" fillColor="#93c5fd" unit="N"
                            />
                            <DiagramChart
                                title="Bending Moment Diagram (BMD)"
                                xData={results.x} yData={results.bending_moment}
                                yLabel="Moment (N·m)" color="#8b5cf6" fillColor="#c4b5fd" unit="N·m"
                                invertY={invertBMD}
                            />
                            <DiagramChart
                                title="Deflection"
                                xData={results.x} yData={results.deflection}
                                yLabel={`Deflection (${deflectionUnit})`} color="#10b981" fillColor="#6ee7b7"
                                unit={deflectionUnit}
                            />
                            {/* Normal Force Diagram — only show if there are non-zero values */}
                            {results.normal_force && results.normal_force.some(v => Math.abs(v) > 0.01) && (
                                <DiagramChart
                                    title="Normal Force Diagram (NFD)"
                                    xData={results.x} yData={results.normal_force}
                                    yLabel="Normal Force (N)" color="#f59e0b" fillColor="#fde68a" unit="N"
                                    isLast={true}
                                />
                            )}
                        </div>
                    )}

                    {/* Empty state */}
                    {!results && !error && (
                        <div className="glass-card" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <Calculator size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                            <h3 style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: '0.5rem' }}>Ready to Analyse</h3>
                            <p style={{ fontSize: '0.85rem' }}>
                                Define your beam, supports, and loads on the left, then click <strong>Analyse Beam</strong>.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
