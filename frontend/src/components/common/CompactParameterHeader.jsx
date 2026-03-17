import React, { useMemo } from 'react';
import { useDimensionStore } from '../../store/dimensionStore';

export default function CompactParameterHeader({ dimension, label, selectedUnit, onUnitChange }) {
    const dimStore = useDimensionStore();
    const dim = dimStore.dimensionMap[dimension];

    // Sort units: SI base first, then base types, then others
    const sortedUnits = useMemo(() => {
        if (!dim || !dim.units) return [];
        return [...dim.units].sort((a, b) => {
            if (a.is_base_si && !b.is_base_si) return -1;
            if (!a.is_base_si && b.is_base_si) return 1;
            if (a.is_base && !b.is_base) return -1;
            if (!a.is_base && b.is_base) return 1;
            return a.name.localeCompare(b.name);
        });
    }, [dim]);

    if (!dim) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{label}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>—</span>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
            <select
                value={selectedUnit?.symbol || ''}
                onChange={(e) => {
                    const unit = dim.units.find(u => u.symbol === e.target.value);
                    if (unit && onUnitChange) {
                        onUnitChange(unit);
                    }
                }}
                style={{
                    fontSize: '0.75rem',
                    padding: '2px 18px 2px 6px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-card)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    outline: 'none',
                    appearance: 'auto'
                }}
                onClick={(e) => e.stopPropagation()}
                title={`Select unit for ${label}`}
            >
                <option value="" disabled>Select unit...</option>
                {sortedUnits.map(u => (
                    <option key={u.id || u.symbol} value={u.symbol}>
                        {u.symbol}
                    </option>
                ))}
            </select>
        </div>
    );
}
