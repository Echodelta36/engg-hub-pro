import { useState, useEffect } from 'react'
import { useDimensionStore } from '../../store/dimensionStore'

/**
 * ParameterInput
 * 'Industrial Precision' styled component replacing the static UnitSelector.
 * 
 * Props:
 * - dimension: String (e.g., 'Length', 'Force')
 * - value: Double representing the base-SI value. 
 * - onChange: Callback function returning the updated base-SI value.
 * - onUnitChange: (Optional) Callback returning the active unit object.
 * - label: String indicating the input label.
 */
export default function ParameterInput({ dimension, value, onChange, onUnitChange, label }) {
    const dimData = useDimensionStore(state => state.getDimension(dimension))

    // Fall back to the base SI unit initially.
    const [selectedUnit, setSelectedUnit] = useState(null)
    const [displayValue, setDisplayValue] = useState('')

    // Lock onto base unit on first load
    useEffect(() => {
        if (dimData && !selectedUnit) {
            const baseUnit = dimData.units.find(u => u.is_base_si)
            if (baseUnit) {
                setSelectedUnit(baseUnit)
                if (onUnitChange) onUnitChange(baseUnit)
            }
        }
    }, [dimData, selectedUnit])

    // Track external changes to 'value' and sync the display input
    useEffect(() => {
        if (value == null) {
            setDisplayValue('')
        } else if (selectedUnit) {
            // Invert the multiplier to convert Base-SI -> Unit Display Value
            const valInUnit = value / selectedUnit.multiplier_to_si

            // Avoid clobbering the user's active typing (e.g., "5." vs "5") 
            // by checking if numerics match before forcing an update.
            if (parseFloat(displayValue) !== valInUnit) {
                // Rounding cleanly to ~6 precision to avoid deep floating inaccuracies
                setDisplayValue(parseFloat(valInUnit.toPrecision(6)).toString())
            }
        }
    }, [value, selectedUnit])

    const handleValueChange = (e) => {
        const str = e.target.value
        setDisplayValue(str)
        const parsed = parseFloat(str)
        if (!isNaN(parsed) && selectedUnit) {
            // Output true Base-SI scale 
            onChange(parsed * selectedUnit.multiplier_to_si)
        } else {
            onChange(null)
        }
    }

    const handleUnitChange = (e) => {
        const sym = e.target.value
        if (!dimData) return
        const newUnit = dimData.units.find(u => u.symbol === sym)
        if (newUnit) {
            setSelectedUnit(newUnit)
            if (onUnitChange) onUnitChange(newUnit)
            // Re-render the instant conversion immediately, keeping SI value static
            if (value != null) {
                const newVal = value / newUnit.multiplier_to_si
                setDisplayValue(parseFloat(newVal.toPrecision(6)).toString())
            }
        }
    }

    // Skeleton loader while dimension map fetches
    if (!dimData) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {label && <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</label>}
                <div style={{ height: '36px', borderRadius: '4px', background: 'var(--bg-elevated)', animation: 'pulse 1.5s infinite opacity-50' }}></div>
            </div>
        )
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
            {label && <label className="metric-label">{label}</label>}
            <div
                className="input-group"
                style={{
                    display: 'flex',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
            >
                <input
                    type="number"
                    value={displayValue}
                    onChange={handleValueChange}
                    style={{
                        flex: 1,
                        background: 'transparent',
                        border: 'none',
                        padding: '0.4rem 0.6rem',
                        fontSize: '0.9rem',
                        outline: 'none',
                        color: 'var(--text-primary)',
                        fontFamily: 'Roboto Mono, monospace'
                    }}
                    placeholder="0.0"
                    step="any"
                />
                <select
                    value={selectedUnit?.symbol || ''}
                    onChange={handleUnitChange}
                    style={{
                        background: 'var(--bg-surface)',
                        border: 'none',
                        borderLeft: '1px solid var(--border-subtle)',
                        padding: '0 0.5rem',
                        fontSize: '0.85rem',
                        fontWeight: 500,
                        color: 'var(--text-secondary)',
                        outline: 'none',
                        cursor: 'pointer'
                    }}
                >
                    {dimData.units.map(u => (
                        <option key={u.id} value={u.symbol}>{u.symbol}</option>
                    ))}
                </select>
            </div>
        </div>
    )
}
