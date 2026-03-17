import axios from 'axios'

/**
 * Centralized Axios client.
 * All requests go to /api (proxied to FastAPI on port 8000 by Vite).
 */
const apiClient = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
})

// -----------------------------------------------------------------------
// Materials
// -----------------------------------------------------------------------

/**
 * Fetch materials with optional search and category filter.
 * @param {Object} params - { search, category, skip, limit }
 */
export const getMaterials = (params = {}) =>
    apiClient.get('/materials/', { params }).then(r => r.data)

/**
 * Fetch a single material by ID.
 */
export const getMaterial = (id) =>
    apiClient.get(`/materials/${id}`).then(r => r.data)

/**
 * Create a new material (all values must be in SI).
 */
export const createMaterial = (payload) =>
    apiClient.post('/materials/', payload).then(r => r.data)

// -----------------------------------------------------------------------
// Global Parameter Registry
// -----------------------------------------------------------------------

export const getDimensions = async () => {
    const res = await apiClient.get('/dimensions/')
    return res.data
}

// -----------------------------------------------------------------------
// Projects Database
// -----------------------------------------------------------------------

export const getProjects = async () => {
    const res = await apiClient.get('/projects/')
    return res.data
}

export const getProject = async (id) => {
    const res = await apiClient.get(`/projects/${id}`)
    return res.data
}

export const createProject = async (data) => {
    const res = await apiClient.post('/projects/', data)
    return res.data
}

// -----------------------------------------------------------------------
// Beam Calculator
// -----------------------------------------------------------------------

/**
 * Solve an indeterminate beam.
 * @param {Object} payload - BeamSolveRequest schema
 */
export const solveBeam = (payload) =>
    apiClient.post('/calculators/beam/solve', payload).then(r => r.data)

/**
 * Get supported unit categories and symbols for the beam module.
 */
export const getBeamUnits = () =>
    apiClient.get('/calculators/beam/units').then(r => r.data)

// -----------------------------------------------------------------------
// Shared API error utility
// -----------------------------------------------------------------------

/**
 * Extract a human-readable error message from an Axios error.
 * Handles the UNIT_MISMATCH error format from the backend.
 *
 * @param {Error} err - Axios error object
 * @returns {{ isUnitMismatch: boolean, message: string }}
 */
export const parseApiError = (err) => {
    const detail = err?.response?.data?.detail
    if (detail && typeof detail === 'object') {
        return {
            isUnitMismatch: detail.error === 'UNIT_MISMATCH',
            message: detail.message || 'An error occurred.',
        }
    }
    if (typeof detail === 'string') {
        return { isUnitMismatch: false, message: detail }
    }
    return { isUnitMismatch: false, message: err?.message || 'Network error.' }
}

export default apiClient
