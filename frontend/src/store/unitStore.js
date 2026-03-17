/**
 * Global Unit Intelligence Store (Zustand)
 * =========================================
 * Manages the global unit system preference (Metric / Imperial).
 * Any component that reads from this store will re-render automatically
 * whenever the user switches the unit system from the sidebar toggle.
 *
 * Unit resolver helpers (`resolveUnit`) translate the global preference
 * into a concrete unit symbol for each physical category.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// -----------------------------------------------------------------------
// Default unit sets per system
// -----------------------------------------------------------------------
export const UNIT_SYSTEMS = {
    metric: {
        label: 'Metric (SI)',
        units: {
            length: 'mm',
            force: 'kN',
            pressure: 'MPa',
            mass: 'kg',
            density: 'kg/m³',
            moment: 'kN·m',
            temperature: 'C',
            voltage: 'V',
            thermal_expansion: '×10⁻⁶/K',
            thermal_conductivity: 'W/m·K',
        },
    },
    imperial: {
        label: 'Imperial (US)',
        units: {
            length: 'inch',
            force: 'lbf',
            pressure: 'psi',
            mass: 'lb',
            density: 'lb/ft³',
            moment: 'lbf·ft',
            temperature: 'F',
            voltage: 'V',
            thermal_expansion: '×10⁻⁶/°F',
            thermal_conductivity: 'BTU/h·ft·°F',
        },
    },
}

// Available unit options per category (for dropdowns)
export const UNIT_OPTIONS = {
    length: ['nm', 'um', 'mm', 'cm', 'm', 'km', 'mil', 'inch', 'ft'],
    force: ['N', 'kN', 'MN', 'lbf', 'kip'],
    pressure: ['Pa', 'kPa', 'MPa', 'GPa', 'psi', 'ksi'],
    mass: ['mg', 'g', 'kg', 'tonne', 'oz', 'lb'],
    density: ['kg/m³', 'g/cm³', 'lb/ft³', 'lb/in³'],
    moment: ['N·m', 'kN·m', 'lbf·ft', 'lbf·in'],
    temperature: ['K', 'C', 'F'],
    voltage: ['mV', 'V', 'kV'],
    thermal_expansion: ['1/K', '1/C', '1/F', 'µm/m·K', '×10⁻⁶/K', '×10⁻⁶/°F'],
    thermal_conductivity: ['W/m·K', 'BTU/h·ft·°F'],
}

// Global Unit Engine conversions to Base-SI
export const UNIT_CONVERSIONS = {
    length: { nm: 1e-9, um: 1e-6, 'µm': 1e-6, mm: 1e-3, cm: 1e-2, m: 1.0, km: 1e3, mil: 0.0000254, inch: 0.0254, 'in': 0.0254, ft: 0.3048 },
    force: { N: 1.0, kN: 1e3, MN: 1e6, lbf: 4.44822, kip: 4448.22 },
    pressure: { Pa: 1.0, kPa: 1e3, MPa: 1e6, GPa: 1e9, psi: 6894.76, ksi: 6.89476e6 },
    mass: { mg: 1e-6, g: 1e-3, kg: 1.0, tonne: 1e3, oz: 0.0283495, lb: 0.453592 },
    density: { 'kg/m³': 1.0, 'g/cm³': 1e3, 'lb/ft³': 16.0185, 'lb/in³': 27679.9 },
    moment: { 'N·m': 1.0, 'kN·m': 1e3, 'lbf·ft': 1.35582, 'lbf·in': 0.112985 },
    temperature: { K: 1.0, C: 1.0, F: 5.0 / 9.0 },
    voltage: { mV: 1e-3, V: 1.0, kV: 1e3 },
    thermal_expansion: { '1/K': 1.0, '1/C': 1.0, '1/F': 1.8, 'µm/m·K': 1e-6, '×10⁻⁶/K': 1e-6, '×10⁻⁶/°F': 1.8e-6 },
    thermal_conductivity: { 'W/m·K': 1.0, 'BTU/h·ft·°F': 1.73073 },
}

/** 
 * Convert an SI value to the target unit for display.
 * Example: Base-SI length is meters. To display in mm, divide by 1e-3.
 */
export function convertFromSI(valueSI, category, targetUnit) {
    if (valueSI == null) return null
    const factor = UNIT_CONVERSIONS[category]?.[targetUnit]
    if (!factor) return valueSI
    return valueSI / factor
}

// -----------------------------------------------------------------------
// Store
// -----------------------------------------------------------------------
export const useUnitStore = create(
    persist(
        (set, get) => ({
            /** 'metric' | 'imperial' */
            system: 'metric',

            /**
             * Per-category unit overrides — allows individual fields to deviate
             * from the global system (e.g. use 'm' instead of global 'mm').
             * Shape: { length: 'mm', force: 'kN', ... }
             */
            overrides: {},

            /** Switch the global unit system and clear all overrides. */
            setSystem: (system) => set({ system, overrides: {} }),

            /**
             * Override the unit for a single category.
             * Does NOT change the global system.
             */
            setOverride: (category, unit) =>
                set(state => ({
                    overrides: { ...state.overrides, [category]: unit },
                })),

            /** Clear the override for a specific category. */
            clearOverride: (category) =>
                set(state => {
                    const { [category]: _, ...rest } = state.overrides
                    return { overrides: rest }
                }),

            /**
             * Resolve the active unit for a given category.
             * Priority: override > global system default.
             *
             * @param {string} category - 'length' | 'force' | 'pressure' | 'mass' | 'moment'
             * @returns {string} unit symbol
             */
            resolveUnit: (category) => {
                const state = get()
                return state.overrides[category] ?? UNIT_SYSTEMS[state.system].units[category] ?? 'N'
            },
        }),
        {
            name: 'engg-hub-unit-store',   // localStorage key
            partialize: (state) => ({       // only persist system + overrides
                system: state.system,
                overrides: state.overrides,
            }),
        }
    )
)
