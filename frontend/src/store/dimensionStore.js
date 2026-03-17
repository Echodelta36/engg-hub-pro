import { create } from 'zustand'
import { getDimensions } from '../services/api'

export const useDimensionStore = create((set, get) => ({
    dimensions: [],
    loading: false,
    error: null,

    // Dictionary for fast lookups: { "Length": { id: 1, name: "Length", units: [...] }, ... }
    dimensionMap: {},

    fetchDimensions: async () => {
        if (get().loading || get().dimensions.length > 0) return;
        set({ loading: true, error: null })
        try {
            const data = await getDimensions()
            const map = {}
            data.forEach(d => {
                map[d.name] = d
            })
            set({ dimensions: data, dimensionMap: map, loading: false })
            console.log("Global Parameter Registry loaded:", data.length, "dimensions.")
        } catch (err) {
            set({ error: err.message || 'Failed to fetch dimensions', loading: false })
            console.error("Failed to load Parameter Registry", err)
        }
    },

    getDimension: (name) => {
        return get().dimensionMap[name]
    }
}))
