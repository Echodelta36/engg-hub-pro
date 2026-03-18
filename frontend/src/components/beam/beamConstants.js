export const SUPPORT_TYPES = [
    { value: 'fixed', label: 'Fixed', icon: '▐' },
    { value: 'pinned', label: 'Pinned', icon: '△' },
    { value: 'roller_y', label: 'Roller (Y)', icon: '○' },
    { value: 'roller_x', label: 'Roller (X)', icon: '◁' },
]

export const MATERIAL_PRESETS = [
    { label: 'Steel (E = 200 GPa)', E: 200e9 },
    { label: 'Aluminium 6061 (E = 68.9 GPa)', E: 68.9e9 },
    { label: 'Aluminium 7075 (E = 71.7 GPa)', E: 71.7e9 },
    { label: 'Stainless Steel 304 (E = 193 GPa)', E: 193e9 },
    { label: 'Brass (E = 97 GPa)', E: 97e9 },
    { label: 'Custom', E: null },
]

export const CROSS_SECTIONS = [
    { value: 'rectangular', label: 'Rectangular (b × h)' },
    { value: 'circular', label: 'Circular (d)' },
    { value: 'hollow_circular', label: 'Hollow Tube (D × d)' },
    { value: 'custom', label: 'Custom I value' },
]

export const LENGTH_UNITS = ['mm', 'cm', 'm', 'inch', 'ft']
export const FORCE_UNITS = ['N', 'kN', 'MN', 'lbf', 'kip']
export const MOMENT_UNITS = ['N·m', 'kN·m', 'lbf·ft', 'lbf·in']
export const DIST_LOAD_UNITS = ['N/m', 'kN/m']
export const DEFLECTION_UNITS = ['mm', 'cm', 'm', 'inch']

export function computeI(st, p) {
    if (st === 'rectangular') {
        const b = (p.b || 0) / 1000, h = (p.h || 0) / 1000
        return (b * Math.pow(h, 3)) / 12
    }
    if (st === 'circular') {
        const d = (p.d || 0) / 1000
        return (Math.PI * Math.pow(d, 4)) / 64
    }
    if (st === 'hollow_circular') {
        const D = (p.D_outer || 0) / 1000, di = (p.D_inner || 0) / 1000
        return (Math.PI * (Math.pow(D, 4) - Math.pow(di, 4))) / 64
    }
    return p.I_custom || 8.333e-6
}

export function computeA(st, p) {
    if (st === 'rectangular') {
        const b = (p.b || 0) / 1000, h = (p.h || 0) / 1000
        return b * h
    }
    if (st === 'circular') {
        const d = (p.d || 0) / 1000
        return (Math.PI * Math.pow(d, 2)) / 4
    }
    if (st === 'hollow_circular') {
        const D = (p.D_outer || 0) / 1000, di = (p.D_inner || 0) / 1000
        return (Math.PI * (Math.pow(D, 2) - Math.pow(di, 2))) / 4
    }
    return 0.01
}
