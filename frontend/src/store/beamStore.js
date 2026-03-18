/**
 * Beam Calculator State Store (Zustand + sessionStorage persistence)
 * ==================================================================
 * Persists all beam calculator inputs and results across tab/page navigation.
 * State is only cleared on hard refresh or explicit 'Clear' button.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useBeamStore = create(
    persist(
        (set, get) => ({
            // -- Beam params --
            beamLength: 5,
            materialPreset: 0,
            customE: 200,
            sectionType: 'rectangular',
            sectionParams: { b: 100, h: 50, d: 50, D_outer: 50, D_inner: 30, I_custom: 8.333e-6 },

            // -- Stepped beam sections --
            useSteppedBeam: false,
            steppedSections: [],

            // -- Supports --
            supports: [
                { x_position: 0, support_type: 'pinned' },
                { x_position: 5, support_type: 'roller_y' },
            ],

            // -- Point Loads --
            pointLoads: [
                { x_position: 2.5, force: -10000, angle: 90 },
            ],

            // -- Moment Loads --
            momentLoads: [],

            // -- Distributed Loads --
            distLoads: [],

            // -- Results --
            results: null,
            error: null,

            // -- UI state --
            panelCollapsed: false,
            invertBMD: false,
            sidebarCollapsed: false,

            // -- Unit overrides for beam calculator --
            lengthUnit: 'm',
            forceUnit: 'N',
            momentUnit: 'N·m',
            distLoadUnit: 'N/m',
            deflectionUnit: 'mm',

            // -- Actions --
            setBeamLength: (v) => set({ beamLength: v }),
            setMaterialPreset: (v) => set({ materialPreset: v }),
            setCustomE: (v) => set({ customE: v }),
            setSectionType: (v) => set({ sectionType: v }),
            setSectionParams: (fn) => set(state => ({
                sectionParams: typeof fn === 'function' ? fn(state.sectionParams) : fn
            })),

            setUseSteppedBeam: (v) => set({ useSteppedBeam: v }),
            setSteppedSections: (fn) => set(state => ({
                steppedSections: typeof fn === 'function' ? fn(state.steppedSections) : fn
            })),
            addSteppedSection: () => set(state => ({
                steppedSections: [...state.steppedSections, {
                    id: Date.now(),
                    xStart: 0,
                    xEnd: state.beamLength,
                    sectionType: 'rectangular',
                    params: { b: 100, h: 50, d: 50, D_outer: 50, D_inner: 30, I_custom: 8.333e-6 },
                }]
            })),
            removeSteppedSection: (id) => set(state => ({
                steppedSections: state.steppedSections.filter(s => s.id !== id)
            })),
            updateSteppedSection: (id, field, val) => set(state => ({
                steppedSections: state.steppedSections.map(s =>
                    s.id === id ? { ...s, [field]: val } : s
                )
            })),

            setSupports: (fn) => set(state => ({
                supports: typeof fn === 'function' ? fn(state.supports) : fn
            })),
            addSupport: () => set(state => ({
                supports: [...state.supports, { x_position: state.beamLength / 2, support_type: 'pinned' }]
            })),
            removeSupport: (i) => set(state => ({
                supports: state.supports.filter((_, idx) => idx !== i)
            })),
            updateSupport: (i, field, val) => set(state => ({
                supports: state.supports.map((s, idx) => idx === i ? { ...s, [field]: val } : s)
            })),

            setPointLoads: (fn) => set(state => ({
                pointLoads: typeof fn === 'function' ? fn(state.pointLoads) : fn
            })),
            addPointLoad: () => set(state => ({
                pointLoads: [...state.pointLoads, { x_position: state.beamLength / 2, force: -1000, angle: 90 }]
            })),
            removePointLoad: (i) => set(state => ({
                pointLoads: state.pointLoads.filter((_, idx) => idx !== i)
            })),
            updatePointLoad: (i, field, val) => set(state => ({
                pointLoads: state.pointLoads.map((pl, idx) => idx === i ? { ...pl, [field]: val } : pl)
            })),

            // Moment load actions
            setMomentLoads: (fn) => set(state => ({
                momentLoads: typeof fn === 'function' ? fn(state.momentLoads) : fn
            })),
            addMomentLoad: () => set(state => ({
                momentLoads: [...state.momentLoads, { x_position: state.beamLength / 2, moment: 1000 }]
            })),
            removeMomentLoad: (i) => set(state => ({
                momentLoads: state.momentLoads.filter((_, idx) => idx !== i)
            })),
            updateMomentLoad: (i, field, val) => set(state => ({
                momentLoads: state.momentLoads.map((ml, idx) => idx === i ? { ...ml, [field]: val } : ml)
            })),

            setDistLoads: (fn) => set(state => ({
                distLoads: typeof fn === 'function' ? fn(state.distLoads) : fn
            })),
            addDistLoad: () => set(state => ({
                distLoads: [...state.distLoads, { x_start: 0, x_end: state.beamLength, w_start: -500, w_end: -500, angle: 90 }]
            })),
            removeDistLoad: (i) => set(state => ({
                distLoads: state.distLoads.filter((_, idx) => idx !== i)
            })),
            updateDistLoad: (i, field, val) => set(state => ({
                distLoads: state.distLoads.map((dl, idx) => idx === i ? { ...dl, [field]: val } : dl)
            })),

            setResults: (r) => set({ results: r }),
            setError: (e) => set({ error: e }),
            setPanelCollapsed: (v) => set({ panelCollapsed: v }),
            togglePanel: () => set(state => ({ panelCollapsed: !state.panelCollapsed })),
            setInvertBMD: (v) => set({ invertBMD: v }),
            toggleInvertBMD: () => set(state => ({ invertBMD: !state.invertBMD })),
            toggleSidebar: () => set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),

            setLengthUnit: (v) => set({ lengthUnit: v }),
            setForceUnit: (v) => set({ forceUnit: v }),
            setMomentUnit: (v) => set({ momentUnit: v }),
            setDistLoadUnit: (v) => set({ distLoadUnit: v }),
            setDeflectionUnit: (v) => set({ deflectionUnit: v }),

            clearAll: () => set({
                beamLength: 5,
                materialPreset: 0,
                customE: 200,
                sectionType: 'rectangular',
                sectionParams: { b: 100, h: 50, d: 50, D_outer: 50, D_inner: 30, I_custom: 8.333e-6 },
                useSteppedBeam: false,
                steppedSections: [],
                supports: [
                    { x_position: 0, support_type: 'pinned' },
                    { x_position: 5, support_type: 'roller_y' },
                ],
                pointLoads: [
                    { x_position: 2.5, force: -10000, angle: 90 },
                ],
                momentLoads: [],
                distLoads: [],
                results: null,
                error: null,
                invertBMD: false,
            }),
        }),
        {
            name: 'engg-hub-beam-store',
            storage: {
                getItem: (name) => {
                    const str = sessionStorage.getItem(name)
                    return str ? JSON.parse(str) : null
                },
                setItem: (name, value) => {
                    sessionStorage.setItem(name, JSON.stringify(value))
                },
                removeItem: (name) => {
                    sessionStorage.removeItem(name)
                },
            },
        }
    )
)
