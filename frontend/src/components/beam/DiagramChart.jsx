import { useState, useRef } from 'react'

export default function DiagramChart({ title, xData, yData, yLabel, color, unit, fillColor, invertY, isLast }) {
    const svgRef = useRef(null)
    const [tooltip, setTooltip] = useState(null)
    if (!xData?.length || !yData?.length) return null
    const dd = invertY ? yData.map(v => -v) : yData

    const W = 750, H = 200, pad = { t: 28, r: 30, b: 40, l: 70 }
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b

    const xMin = Math.min(...xData), xMax = Math.max(...xData)
    const rawYMin = Math.min(...dd, 0), rawYMax = Math.max(...dd, 0)
    // Add 10% padding to y range to prevent label clipping
    const yPad = (rawYMax - rawYMin) * 0.12 || 0.1
    const yMin = rawYMin - yPad, yMax = rawYMax + yPad
    const yR = yMax - yMin || 1

    const toX = x => pad.l + ((x - xMin) / (xMax - xMin || 1)) * pw
    const toY = y => pad.t + ph - ((y - yMin) / yR) * ph

    const pathD = xData.map((x, i) => `${i === 0 ? 'M' : 'L'}${toX(x).toFixed(2)},${toY(dd[i]).toFixed(2)}`).join(' ')
    const zY = toY(0)
    const fillD = pathD + ` L${toX(xData[xData.length - 1]).toFixed(2)},${zY.toFixed(2)} L${toX(xData[0]).toFixed(2)},${zY.toFixed(2)} Z`

    let maxI = 0, minI = 0
    dd.forEach((v, i) => { if (v > dd[maxI]) maxI = i; if (v < dd[minI]) minI = i })

    const hasPos = dd.some(v => v > 0.001), hasNeg = dd.some(v => v < -0.001)

    const regionCenter = (pos) => {
        let sx = 0, c = 0
        dd.forEach((v, i) => { if ((pos && v > 0) || (!pos && v < 0)) { sx += toX(xData[i]); c++ } })
        if (!c) return null
        return { x: sx / c, y: pos ? (zY + toY(dd[maxI])) / 2 : (zY + toY(dd[minI])) / 2 }
    }
    const posC = hasPos ? regionCenter(true) : null
    const negC = hasNeg ? regionCenter(false) : null

    // Smart tick generation
    const yTicks = [], xTicks = []
    for (let i = 0; i <= 5; i++) yTicks.push(rawYMin + ((rawYMax - rawYMin) * i) / 5)
    for (let i = 0; i <= 6; i++) xTicks.push(xMin + ((xMax - xMin) * i) / 6)

    const onMove = (e) => {
        const r = svgRef.current.getBoundingClientRect(), sc = W / r.width
        const dx = xMin + ((e.clientX - r.left) * sc - pad.l) / pw * (xMax - xMin)
        let ci = 0, md = Infinity
        for (let i = 0; i < xData.length; i++) { const d = Math.abs(xData[i] - dx); if (d < md) { md = d; ci = i } }
        setTooltip({ x: toX(xData[ci]), y: toY(dd[ci]), vx: xData[ci], vy: dd[ci] })
    }

    const fmtPk = v => {
        const a = Math.abs(v)
        if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M ' + unit
        if (a >= 1e3) return (v / 1e3).toFixed(2) + 'k ' + unit
        return v.toFixed(2) + ' ' + unit
    }
    const fmtTk = v => {
        const a = Math.abs(v)
        if (a >= 1e6) return (v / 1e6).toFixed(1) + 'M'
        if (a >= 1e3) return (v / 1e3).toFixed(1) + 'k'
        return v.toFixed(2)
    }

    // Check if max/min labels would overlap
    const maxLabelY = toY(dd[maxI])
    const minLabelY = toY(dd[minI])
    const maxLabelX = toX(xData[maxI])
    const minLabelX = toX(xData[minI])
    const labelsOverlap = Math.abs(maxLabelX - minLabelX) < 60 && Math.abs(maxLabelY - minLabelY) < 24

    return (
        <div style={{ borderBottom: isLast ? 'none' : '1px solid var(--border)', padding: '0.75rem 1rem 0.5rem' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {title}
            </div>
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }}
                onMouseMove={onMove} onMouseLeave={() => setTooltip(null)}>
                {/* Grid background */}
                <rect x={pad.l} y={pad.t} width={pw} height={ph} fill="none" stroke="var(--text-muted)" strokeWidth={0.5} opacity={0.3} />

                {/* Light grid lines */}
                {yTicks.map((v, i) => (
                    <line key={`yg${i}`} x1={pad.l} y1={toY(v)} x2={W - pad.r} y2={toY(v)}
                        stroke="var(--text-muted)" strokeWidth={0.3} opacity={0.3} />
                ))}

                {/* Fill area */}
                <path d={fillD} fill={fillColor || color} opacity={0.18} />

                {/* Zero line */}
                <line x1={pad.l} y1={zY} x2={W - pad.r} y2={zY}
                    stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="6 3" />

                {/* Main curve */}
                <path d={pathD} fill="none" stroke={color} strokeWidth={2.5} />

                {/* +/- region indicators */}
                {posC && (
                    <g>
                        <circle cx={posC.x} cy={posC.y} r={13} fill="white" stroke={color} strokeWidth={1.5} opacity={0.85} />
                        <text x={posC.x} y={posC.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={color}>+</text>
                    </g>
                )}
                {negC && (
                    <g>
                        <circle cx={negC.x} cy={negC.y} r={13} fill="white" stroke={color} strokeWidth={1.5} opacity={0.85} />
                        <text x={negC.x} y={negC.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill={color}>−</text>
                    </g>
                )}

                {/* Peak labels with overlap avoidance */}
                {Math.abs(dd[maxI]) > 0.001 && (
                    <g>
                        {/* Background rect for readability */}
                        <rect x={maxLabelX - 45} y={maxLabelY - 18} width={90} height={14}
                            fill="var(--bg-surface)" opacity={0.8} rx={2} />
                        <text x={maxLabelX} y={maxLabelY - 7}
                            textAnchor="middle" fontSize="11" fontWeight="700" fill={color}
                            fontFamily="Roboto Mono,monospace">
                            {fmtPk(dd[maxI])}
                        </text>
                    </g>
                )}
                {Math.abs(dd[minI]) > 0.001 && minI !== maxI && !labelsOverlap && (
                    <g>
                        <rect x={minLabelX - 45} y={minLabelY + 6} width={90} height={14}
                            fill="var(--bg-surface)" opacity={0.8} rx={2} />
                        <text x={minLabelX} y={minLabelY + 17}
                            textAnchor="middle" fontSize="11" fontWeight="700" fill={color}
                            fontFamily="Roboto Mono,monospace">
                            {fmtPk(dd[minI])}
                        </text>
                    </g>
                )}
                {/* If labels overlap, show min label offset to the side */}
                {Math.abs(dd[minI]) > 0.001 && minI !== maxI && labelsOverlap && (
                    <g>
                        <rect x={minLabelX + 20} y={minLabelY + 2} width={90} height={14}
                            fill="var(--bg-surface)" opacity={0.8} rx={2} />
                        <text x={minLabelX + 65} y={minLabelY + 13}
                            textAnchor="middle" fontSize="11" fontWeight="700" fill={color}
                            fontFamily="Roboto Mono,monospace">
                            {fmtPk(dd[minI])}
                        </text>
                    </g>
                )}

                {/* Y-axis ticks */}
                {yTicks.map((v, i) => (
                    <g key={`y${i}`}>
                        <line x1={pad.l - 4} y1={toY(v)} x2={pad.l} y2={toY(v)} stroke="var(--text-muted)" strokeWidth={0.8} />
                        <text x={pad.l - 8} y={toY(v) + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)"
                            fontFamily="Roboto Mono,monospace">{fmtTk(v)}</text>
                    </g>
                ))}

                {/* X-axis ticks */}
                {xTicks.map((v, i) => (
                    <g key={`x${i}`}>
                        <line x1={toX(v)} y1={H - pad.b} x2={toX(v)} y2={H - pad.b + 5} stroke="var(--text-muted)" strokeWidth={0.8} />
                        <text x={toX(v)} y={H - pad.b + 16} textAnchor="middle" fontSize="10" fill="var(--text-muted)"
                            fontFamily="Roboto Mono,monospace">{v.toFixed(2)}</text>
                    </g>
                ))}

                {/* Axis labels */}
                <text x={pad.l + pw / 2} y={H - 3} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-secondary)">
                    Position (m)
                </text>
                <text transform={`rotate(-90,12,${pad.t + ph / 2})`} x={12} y={pad.t + ph / 2}
                    textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-secondary)">
                    {yLabel}
                </text>

                {/* Tooltip crosshair */}
                {tooltip && (
                    <>
                        <line x1={tooltip.x} y1={pad.t} x2={tooltip.x} y2={H - pad.b}
                            stroke={color} strokeWidth={1} strokeDasharray="4 2" opacity={0.6} />
                        <circle cx={tooltip.x} cy={tooltip.y} r={4.5} fill={color} stroke="white" strokeWidth={2} />
                    </>
                )}
            </svg>
            {tooltip && (
                <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem', paddingBottom: '0.3rem' }}>
                    x = <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{tooltip.vx.toFixed(4)} m</span>
                    &ensp;|&ensp;{yLabel.split('(')[0].trim()} = <span style={{ color, fontWeight: 600 }}>{fmtPk(tooltip.vy)}</span>
                </div>
            )}
        </div>
    )
}
