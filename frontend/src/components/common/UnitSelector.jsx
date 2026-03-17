import { useState } from 'react'
import toast from 'react-hot-toast'
import { AlertCircle } from 'lucide-react'
import { useUnitStore, UNIT_OPTIONS } from '../../store/unitStore'

// -----------------------------------------------------------------------
// Symbol → category mapping (mirrors backend unit_converter.py)
// -----------------------------------------------------------------------
const SYMBOL_TO_CATEGORY = {}
Object.entries(UNIT_OPTIONS).forEach(([cat, symbols]) => {
    symbols.forEach(sym => { SYMBOL_TO_CATEGORY[sym] = cat })
})

export function validateUnit(unit, expectedCategory) {
    const actual = SYMBOL_TO_CATEGORY[unit]
    if (!actual) return `Unit "${unit}" is not recognised.`
    if (actual !== expectedCategory) {
        const valid = UNIT_OPTIONS[expectedCategory] || []
        return (
            `"${unit}" is a ${actual} unit, but a ${expectedCategory} unit is required. ` +
            `Suggestions: ${valid.join(', ')}`
        )
    }
    return null
}

// -----------------------------------------------------------------------
// Toast component (glassmorphism styled)
// -----------------------------------------------------------------------
function MismatchToast({ message }) {
    return (
        <div style={{
            display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.35)',
            borderRadius: 10, padding: '0.75rem 1rem',
            maxWidth: 360, backdropFilter: 'blur(14px)',
            color: '#f87171',
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}>
            <AlertCircle size={15} style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
                <strong style={{ fontSize: '0.78rem', display: 'block', marginBottom: 2 }}>
                    Unit Mismatch
                </strong>
                <span style={{ fontSize: '0.76rem', lineHeight: 1.45 }}>{message}</span>
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------
// UnitSelector component — connected to Zustand global store
// -----------------------------------------------------------------------
/**
 * Props:
 *   id               {string}   unique HTML id for the input
 *   label            {string}   field label
 *   value            {number}   numeric value (controlled)
 *   unit             {string|undefined}  if provided, use as controlled unit; otherwise reads from store
 *   expectedCategory {string}   'length' | 'force' | 'pressure' | 'mass' | 'moment'
 *   onChange         (value: number, unit: string) => void
 *   placeholder      {string}
 *   useGlobalUnit    {boolean}  default true — reads/writes global store for this category
 */
export default function UnitSelector({
    id,
    label,
    value,
    unit: unitProp,
    expectedCategory,
    onChange,
    placeholder = '0.00',
    useGlobalUnit = true,
}) {
    const resolveUnit = useUnitStore(s => s.resolveUnit)
    const setOverride = useUnitStore(s => s.setOverride)
    const [hasError, setHasError] = useState(false)

    // If no unit is passed as a prop, resolve from the global store
    const activeUnit = unitProp ?? resolveUnit(expectedCategory)
    const displayUnits = UNIT_OPTIONS[expectedCategory] || []

    const handleUnitChange = (e) => {
        const newUnit = e.target.value
        const error = validateUnit(newUnit, expectedCategory)

        if (error) {
            setHasError(true)
            toast.custom(() => <MismatchToast message={error} />, {
                duration: 5000,
                id: `mismatch-${id}`,
            })
        } else {
            setHasError(false)
            // Write to global store so every connected component updates
            if (useGlobalUnit) setOverride(expectedCategory, newUnit)
        }

        onChange(value, newUnit)
    }

    const handleValueChange = (e) => {
        onChange(parseFloat(e.target.value) || 0, activeUnit)
    }

    return (
        <div className="input-group">
            {label && <label className="input-label" htmlFor={id}>{label}</label>}
            <div style={{ display: 'flex', gap: '0.375rem' }}>
                <input
                    id={id}
                    type="number"
                    className={`input-field${hasError ? ' error' : ''}`}
                    value={value}
                    onChange={handleValueChange}
                    placeholder={placeholder}
                    step="any"
                    style={{ flex: 1 }}
                    aria-label={label || id}
                    aria-invalid={hasError}
                />
                <select
                    id={`${id}-unit`}
                    className="unit-select"
                    value={activeUnit}
                    onChange={handleUnitChange}
                    aria-label={`Unit for ${label || id}`}
                >
                    {displayUnits.map(u => (
                        <option key={u} value={u}>{u}</option>
                    ))}
                </select>
            </div>
        </div>
    )
}
