import { Plus, Trash2, Info } from 'lucide-react'
import { useBeamStore } from '../../store/beamStore'
import {
    SUPPORT_TYPES, MATERIAL_PRESETS, CROSS_SECTIONS,
    LENGTH_UNITS, FORCE_UNITS, MOMENT_UNITS, DIST_LOAD_UNITS, DEFLECTION_UNITS,
} from './beamConstants'

function UnitDropdown({ value, onChange, options }) {
    return (
        <select value={value} onChange={e => onChange(e.target.value)} className="beam-unit-select">
            {options.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
    )
}

function CrossSectionFields({ sectionType, params, onParamsChange, ls, is, rs }) {
    if (sectionType === 'rectangular') {
        return (
            <div style={rs}>
                <div style={{ flex: 1 }}>
                    <label style={ls}>b – Width (mm)</label>
                    <input type="number" step="1" value={params.b}
                        onChange={e => onParamsChange(p => ({ ...p, b: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
                <div style={{ flex: 1 }}>
                    <label style={ls}>h – Height (mm)</label>
                    <input type="number" step="1" value={params.h}
                        onChange={e => onParamsChange(p => ({ ...p, h: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
            </div>
        )
    }
    if (sectionType === 'circular') {
        return (
            <div style={rs}>
                <div style={{ flex: 1 }}>
                    <label style={ls}>d – Diameter (mm)</label>
                    <input type="number" step="1" value={params.d}
                        onChange={e => onParamsChange(p => ({ ...p, d: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
            </div>
        )
    }
    if (sectionType === 'hollow_circular') {
        return (
            <div style={rs}>
                <div style={{ flex: 1 }}>
                    <label style={ls}>D – Outer Dia (mm)</label>
                    <input type="number" step="1" value={params.D_outer}
                        onChange={e => onParamsChange(p => ({ ...p, D_outer: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
                <div style={{ flex: 1 }}>
                    <label style={ls}>d – Inner Dia (mm)</label>
                    <input type="number" step="1" value={params.D_inner}
                        onChange={e => onParamsChange(p => ({ ...p, D_inner: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
            </div>
        )
    }
    if (sectionType === 'custom') {
        return (
            <div style={rs}>
                <div style={{ flex: 1 }}>
                    <label style={ls}>I (m⁴)</label>
                    <input type="number" step="1e-8" value={params.I_custom}
                        onChange={e => onParamsChange(p => ({ ...p, I_custom: parseFloat(e.target.value) || 0 }))} style={is} />
                </div>
            </div>
        )
    }
    return null
}

export default function BeamInputPanel({ E_Pa, I_m4, A_m2 }) {
    const store = useBeamStore()
    const {
        beamLength, materialPreset, customE, sectionType, sectionParams,
        useSteppedBeam, steppedSections,
        supports, pointLoads, momentLoads, distLoads,
        lengthUnit, forceUnit, momentUnit, distLoadUnit,
    } = store

    const is = { width: '100%', padding: '0.4rem 0.5rem', background: 'var(--glass-bg)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: '0.82rem', fontFamily: 'Roboto Mono,monospace' }
    const ss = { ...is, cursor: 'pointer' }
    const ls = { fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.2rem', display: 'block', letterSpacing: '0.04em' }
    const rs = { display: 'flex', gap: '0.5rem', alignItems: 'flex-end', marginBottom: '0.5rem', flexWrap: 'wrap' }
    const sh = { fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Beam Properties */}
            <div className="glass-card" style={{ padding: '1rem' }}>
                <div style={{ ...sh, marginBottom: '0.75rem' }}>Beam Properties</div>
                <div style={rs}>
                    <div style={{ flex: 1 }}>
                        <label style={ls}>
                            Length <UnitDropdown value={lengthUnit} onChange={store.setLengthUnit} options={LENGTH_UNITS} />
                        </label>
                        <input type="number" step="0.1" min="0.01" value={beamLength}
                            onChange={e => store.setBeamLength(parseFloat(e.target.value) || 0)} style={is} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={ls}>Material</label>
                        <select value={materialPreset} onChange={e => store.setMaterialPreset(parseInt(e.target.value))} style={ss}>
                            {MATERIAL_PRESETS.map((m, i) => <option key={i} value={i}>{m.label}</option>)}
                        </select>
                    </div>
                </div>
                {materialPreset === MATERIAL_PRESETS.length - 1 && (
                    <div style={rs}>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>Custom E (GPa)</label>
                            <input type="number" step="0.1" value={customE}
                                onChange={e => store.setCustomE(parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                    </div>
                )}
                <div style={rs}>
                    <div style={{ flex: 1 }}>
                        <label style={ls}>Cross-Section</label>
                        <select value={sectionType} onChange={e => store.setSectionType(e.target.value)} style={ss}>
                            {CROSS_SECTIONS.map(cs => <option key={cs.value} value={cs.value}>{cs.label}</option>)}
                        </select>
                    </div>
                </div>
                <CrossSectionFields sectionType={sectionType} params={sectionParams}
                    onParamsChange={store.setSectionParams} ls={ls} is={is} rs={rs} />

                {/* ============================================================
                   STEPPED BEAM UI — commented out / non-working stage
                   Uncomment the block below when ready to work on stepped beam.
                   ============================================================ */}
                {/* <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <input type="checkbox" checked={useSteppedBeam}
                        onChange={e => store.setUseSteppedBeam(e.target.checked)} id="stepped-toggle" />
                    <label htmlFor="stepped-toggle" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                        Stepped Beam (variable cross-section)
                    </label>
                </div>
                {useSteppedBeam && (
                    <div style={{ marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                        {steppedSections.map((sec, i) => (
                            <div key={sec.id} style={{ background: 'var(--glass-bg)', borderRadius: 6, padding: '0.5rem', border: '1px solid var(--border)', marginBottom: '0.4rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)' }}>Section {i + 1}</span>
                                    <button className="btn btn-ghost" style={{ padding: '0.2rem', color: 'var(--color-danger)' }}
                                        onClick={() => store.removeSteppedSection(sec.id)}><Trash2 size={12} /></button>
                                </div>
                                <div style={rs}>
                                    <div style={{ flex: 1 }}>
                                        <label style={ls}>Start ({lengthUnit})</label>
                                        <input type="number" step="0.1" value={sec.xStart}
                                            onChange={e => store.updateSteppedSection(sec.id, 'xStart', parseFloat(e.target.value) || 0)} style={is} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <label style={ls}>End ({lengthUnit})</label>
                                        <input type="number" step="0.1" value={sec.xEnd}
                                            onChange={e => store.updateSteppedSection(sec.id, 'xEnd', parseFloat(e.target.value) || 0)} style={is} />
                                    </div>
                                </div>
                                <div style={rs}>
                                    <div style={{ flex: 1 }}>
                                        <label style={ls}>Type</label>
                                        <select value={sec.sectionType}
                                            onChange={e => store.updateSteppedSection(sec.id, 'sectionType', e.target.value)} style={ss}>
                                            {CROSS_SECTIONS.map(cs => <option key={cs.value} value={cs.value}>{cs.label}</option>)}
                                        </select>
                                    </div>
                                </div>
                                <CrossSectionFields sectionType={sec.sectionType} params={sec.params}
                                    onParamsChange={(fn) => {
                                        const newParams = typeof fn === 'function' ? fn(sec.params) : fn
                                        store.updateSteppedSection(sec.id, 'params', newParams)
                                    }} ls={ls} is={is} rs={rs} />
                            </div>
                        ))}
                        <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', width: '100%', justifyContent: 'center' }}
                            onClick={store.addSteppedSection}>
                            <Plus size={12} /> Add Section
                        </button>
                    </div>
                )} */}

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

            {/* Supports */}
            <div className="glass-card" style={{ padding: '1rem' }}>
                <div style={{ ...sh, marginBottom: '0.5rem' }}>Supports ({supports.length})</div>
                {supports.map((s, i) => (
                    <div key={i} style={{ ...rs, background: 'var(--glass-bg)', borderRadius: 6, padding: '0.4rem', border: '1px solid var(--border)' }}>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>Position ({lengthUnit})</label>
                            <input type="number" step="0.1" value={s.x_position}
                                onChange={e => store.updateSupport(i, 'x_position', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>Type</label>
                            <select value={s.support_type} onChange={e => store.updateSupport(i, 'support_type', e.target.value)} style={ss}>
                                {SUPPORT_TYPES.map(st => <option key={st.value} value={st.value}>{st.icon} {st.label}</option>)}
                            </select>
                        </div>
                        <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }}
                            onClick={() => store.removeSupport(i)}><Trash2 size={13} /></button>
                    </div>
                ))}
                <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
                    onClick={store.addSupport}>
                    <Plus size={12} /> Add
                </button>
            </div>

            {/* Point Loads */}
            <div className="glass-card" style={{ padding: '1rem' }}>
                <div style={{ ...sh, marginBottom: '0.5rem' }}>
                    Point Loads ({pointLoads.length})
                    <UnitDropdown value={forceUnit} onChange={store.setForceUnit} options={FORCE_UNITS} />
                </div>
                {pointLoads.map((pl, i) => (
                    <div key={i} style={{ ...rs, background: 'var(--glass-bg)', borderRadius: 6, padding: '0.4rem', border: '1px solid var(--border)' }}>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>x ({lengthUnit})</label>
                            <input type="number" step="0.1" value={pl.x_position}
                                onChange={e => store.updatePointLoad(i, 'x_position', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>Force ({forceUnit})</label>
                            <input type="number" step="100" value={pl.force}
                                onChange={e => store.updatePointLoad(i, 'force', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <div style={{ flex: 0.6 }}>
                            <label style={ls}>Angle (°)</label>
                            <input type="number" step="1" min="0" max="360" value={pl.angle}
                                onChange={e => store.updatePointLoad(i, 'angle', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }}
                            onClick={() => store.removePointLoad(i)}><Trash2 size={13} /></button>
                    </div>
                ))}
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                    <Info size={10} style={{ verticalAlign: 'middle' }} /> Negative force = downward. Angle 90° = vertical.
                </div>
                <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
                    onClick={store.addPointLoad}>
                    <Plus size={12} /> Add
                </button>
            </div>

            {/* Moment Loads */}
            <div className="glass-card" style={{ padding: '1rem' }}>
                <div style={{ ...sh, marginBottom: '0.5rem' }}>
                    Moment Loads ({momentLoads.length})
                    <UnitDropdown value={momentUnit} onChange={store.setMomentUnit} options={MOMENT_UNITS} />
                </div>
                {momentLoads.map((ml, i) => (
                    <div key={i} style={{ ...rs, background: 'var(--glass-bg)', borderRadius: 6, padding: '0.4rem', border: '1px solid var(--border)' }}>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>x ({lengthUnit})</label>
                            <input type="number" step="0.1" value={ml.x_position}
                                onChange={e => store.updateMomentLoad(i, 'x_position', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={ls}>Moment ({momentUnit})</label>
                            <input type="number" step="100" value={ml.moment}
                                onChange={e => store.updateMomentLoad(i, 'moment', parseFloat(e.target.value) || 0)} style={is} />
                        </div>
                        <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }}
                            onClick={() => store.removeMomentLoad(i)}><Trash2 size={13} /></button>
                    </div>
                ))}
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                    <Info size={10} style={{ verticalAlign: 'middle' }} /> Positive = counter-clockwise (CCW). Negative = clockwise (CW).
                </div>
                <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
                    onClick={store.addMomentLoad}>
                    <Plus size={12} /> Add
                </button>
            </div>

            {/* Distributed Loads */}
            <div className="glass-card" style={{ padding: '1rem' }}>
                <div style={{ ...sh, marginBottom: distLoads.length > 0 ? '0.5rem' : 0 }}>
                    Distributed Loads ({distLoads.length})
                    <UnitDropdown value={distLoadUnit} onChange={store.setDistLoadUnit} options={DIST_LOAD_UNITS} />
                </div>
                {distLoads.map((dl, i) => (
                    <div key={i} style={{ background: 'var(--glass-bg)', borderRadius: 6, padding: '0.5rem', border: '1px solid var(--border)', marginBottom: '0.4rem' }}>
                        <div style={rs}>
                            <div style={{ flex: 1 }}>
                                <label style={ls}>x_start ({lengthUnit})</label>
                                <input type="number" step="0.1" value={dl.x_start}
                                    onChange={e => store.updateDistLoad(i, 'x_start', parseFloat(e.target.value) || 0)} style={is} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={ls}>x_end ({lengthUnit})</label>
                                <input type="number" step="0.1" value={dl.x_end}
                                    onChange={e => store.updateDistLoad(i, 'x_end', parseFloat(e.target.value) || 0)} style={is} />
                            </div>
                            <button className="btn btn-ghost" style={{ padding: '0.3rem', color: 'var(--color-danger)' }}
                                onClick={() => store.removeDistLoad(i)}><Trash2 size={13} /></button>
                        </div>
                        <div style={rs}>
                            <div style={{ flex: 1 }}>
                                <label style={ls}>w_start ({distLoadUnit})</label>
                                <input type="number" step="100" value={dl.w_start}
                                    onChange={e => store.updateDistLoad(i, 'w_start', parseFloat(e.target.value) || 0)} style={is} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={ls}>w_end ({distLoadUnit})</label>
                                <input type="number" step="100" value={dl.w_end}
                                    onChange={e => store.updateDistLoad(i, 'w_end', parseFloat(e.target.value) || 0)} style={is} />
                            </div>
                        </div>
                    </div>
                ))}
                <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem', width: '100%', justifyContent: 'center', marginTop: '0.4rem' }}
                    onClick={store.addDistLoad}>
                    <Plus size={12} /> Add
                </button>
            </div>
        </div>
    )
}
