/**
 * BeamSchematic — Professional SVG beam diagram
 * Three-row label system to avoid overlap. Distributed load labels inside the area.
 * Moment arrows centered on beam axis.
 */
export default function BeamSchematic({ length, supports, pointLoads, momentLoads, distLoads, lengthUnit, reactions }) {
    if (!length || length <= 0) return null

    // ── Layout ──
    const W = 820, H = 380
    const pad = { l: 90, r: 90 }
    const pw = W - pad.l - pad.r
    const cy = 185  // beam center y (longitudinal axis)
    const toX = x => pad.l + (x / length) * pw
    const beamThick = 8

    // ── Colors — distinct per load type ──
    const supportColor = '#334155'
    const pointLoadColor = '#1d4ed8'   // blue-700 for point loads
    const distLabelColor = '#0369a1'   // sky-700 for distributed loads
    const distFill = 'rgba(186, 230, 253, 0.55)' // sky-200
    const distStroke = '#0369a1'       // sky-700 for distributed load outline
    const momentColor = '#7c3aed'      // violet-600 for moments
    const reactionColor = '#15803d'    // green-700 for reactions
    const dimColor = '#475569'
    const beamFill = '#cbd5e1'
    const beamStroke = '#334155'

    const fontFamily = "'Segoe UI', system-ui, -apple-system, sans-serif"
    const hatchId = 'hatch-fixed'

    // ── Formatters ──
    const fmtForce = (v) => {
        const a = Math.abs(v)
        if (a >= 1e6) return `${(v / 1e6).toFixed(2)} MN`
        if (a >= 1e3) return `${(v / 1e3).toFixed(2)} kN`
        return `${v.toFixed(1)} N`
    }
    const fmtMoment = (v) => {
        const a = Math.abs(v)
        if (a >= 1e6) return `${(v / 1e6).toFixed(2)} MN·m`
        if (a >= 1e3) return `${(v / 1e3).toFixed(2)} kN·m`
        return `${v.toFixed(1)} N·m`
    }

    // ── Key Y positions ──
    const beamTop = cy - beamThick / 2
    const beamBot = cy + beamThick / 2
    const dimY = cy + 100

    // Three label rows above the beam (row 1 closest to beam, row 3 highest)
    const labelRow1 = 80
    const labelRow2 = 58
    const labelRow3 = 36

    // ── Collect dimension positions ──
    const labelPositions = new Set([0, length])
    supports.forEach(s => labelPositions.add(s.x_position))
    pointLoads.forEach(pl => labelPositions.add(pl.x_position))
    ;(momentLoads || []).forEach(ml => labelPositions.add(ml.x_position))
    ;(distLoads || []).forEach(dl => { labelPositions.add(dl.x_start); labelPositions.add(dl.x_end) })
    const sortedPositions = [...labelPositions].filter(p => p >= 0 && p <= length).sort((a, b) => a - b)

    // ── Build labels for point loads and moment loads (NOT dist — those go inside area) ──
    const labelItems = []
    pointLoads.forEach((pl, i) => {
        labelItems.push({
            x: toX(pl.x_position),
            text: fmtForce(Math.abs(pl.force)) + ((pl.angle || 90) !== 90 ? ` @${pl.angle}°` : ''),
            color: pointLoadColor,
            type: 'point',
            index: i
        })
    })
    ;(momentLoads || []).forEach((ml, i) => {
        labelItems.push({
            x: toX(ml.x_position),
            origX: toX(ml.x_position),
            text: fmtMoment(Math.abs(ml.moment)),
            color: momentColor,
            type: 'moment',
            index: i
        })
    })

    // Sort by x position
    labelItems.sort((a, b) => a.x - b.x)

    // Assign rows using greedy collision detection
    // Each row tracks the rightmost x used
    const rowEndX = [0, 0, 0] // row 0, 1, 2
    const rowYs = [labelRow1, labelRow2, labelRow3]
    const minTextWidth = 70

    labelItems.forEach(item => {
        // Estimate text width
        const halfW = minTextWidth / 2
        const leftEdge = item.x - halfW

        // Try each row, pick the first that doesn't overlap
        let assigned = false
        for (let r = 0; r < 3; r++) {
            if (leftEdge >= rowEndX[r]) {
                item.row = r
                item.labelY = rowYs[r]
                rowEndX[r] = item.x + halfW + 5
                assigned = true
                break
            }
        }
        // If all rows overlap, use the row with the smallest overshoot
        if (!assigned) {
            let bestRow = 0, bestOverlap = Infinity
            for (let r = 0; r < 3; r++) {
                const overlap = rowEndX[r] - leftEdge
                if (overlap < bestOverlap) {
                    bestOverlap = overlap
                    bestRow = r
                }
            }
            item.row = bestRow
            item.labelY = rowYs[bestRow]
            rowEndX[bestRow] = item.x + halfW + 5
        }
    })

    return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', marginBottom: '0.25rem' }}>
            <defs>
                <pattern id={hatchId} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="5" stroke={supportColor} strokeWidth="1.2" opacity="0.6" />
                </pattern>
            </defs>

            {/* ─── Beam ─── */}
            <rect x={toX(0)} y={beamTop} width={toX(length) - toX(0)} height={beamThick}
                fill={beamFill} stroke={beamStroke} strokeWidth={1.5} rx={1} />

            {/* ─── Supports ─── */}
            {supports.map((s, i) => {
                const sx = toX(s.x_position)
                const key = `sup-${i}`

                if (s.support_type === 'fixed') {
                    const wallW = 14, wallH = 44
                    const isLeft = s.x_position <= length / 2
                    const wx = isLeft ? sx - wallW : sx
                    return (
                        <g key={key}>
                            <rect x={wx} y={cy - wallH / 2} width={wallW} height={wallH}
                                fill={`url(#${hatchId})`} stroke={supportColor} strokeWidth={1.5} />
                            <line x1={sx} y1={cy - wallH / 2} x2={sx} y2={cy + wallH / 2}
                                stroke={supportColor} strokeWidth={2.5} />
                        </g>
                    )
                }

                if (s.support_type === 'pinned') {
                    const triH = 18, triW = 22
                    const groundY = beamBot + triH
                    return (
                        <g key={key}>
                            <polygon
                                points={`${sx},${beamBot} ${sx - triW / 2},${groundY} ${sx + triW / 2},${groundY}`}
                                fill="none" stroke={supportColor} strokeWidth={2} />
                            <line x1={sx - triW / 2 - 5} y1={groundY} x2={sx + triW / 2 + 5} y2={groundY}
                                stroke={supportColor} strokeWidth={2.5} />
                            {[-3, -2, -1, 0, 1, 2, 3].map(j => (
                                <line key={j} x1={sx + j * 4} y1={groundY}
                                    x2={sx + j * 4 - 4} y2={groundY + 5}
                                    stroke={supportColor} strokeWidth={1} />
                            ))}
                        </g>
                    )
                }

                if (s.support_type === 'roller_y') {
                    const triH = 16, triW = 20, circR = 4
                    const triBase = beamBot + triH
                    const groundY = triBase + circR * 2 + 3
                    return (
                        <g key={key}>
                            <polygon
                                points={`${sx},${beamBot} ${sx - triW / 2},${triBase} ${sx + triW / 2},${triBase}`}
                                fill="none" stroke={supportColor} strokeWidth={2} />
                            <circle cx={sx - circR * 1.8} cy={triBase + circR + 1} r={circR}
                                fill="none" stroke={supportColor} strokeWidth={1.5} />
                            <circle cx={sx + circR * 1.8} cy={triBase + circR + 1} r={circR}
                                fill="none" stroke={supportColor} strokeWidth={1.5} />
                            <line x1={sx - triW / 2 - 5} y1={groundY} x2={sx + triW / 2 + 5} y2={groundY}
                                stroke={supportColor} strokeWidth={2.5} />
                            {[-3, -2, -1, 0, 1, 2, 3].map(j => (
                                <line key={j} x1={sx + j * 4} y1={groundY}
                                    x2={sx + j * 4 - 4} y2={groundY + 5}
                                    stroke={supportColor} strokeWidth={1} />
                            ))}
                        </g>
                    )
                }

                // roller_x
                const triH = 16, triW = 20, circR = 4
                const isLeft = s.x_position <= length / 2
                const dir = isLeft ? -1 : 1
                return (
                    <g key={key}>
                        <polygon
                            points={`${sx},${cy} ${sx + dir * triH},${cy - triW / 2} ${sx + dir * triH},${cy + triW / 2}`}
                            fill="none" stroke={supportColor} strokeWidth={2} />
                        <circle cx={sx + dir * (triH + circR + 2)} cy={cy} r={circR}
                            fill="none" stroke={supportColor} strokeWidth={1.5} />
                        <line x1={sx + dir * (triH + circR * 2 + 4)} y1={cy - triW / 2 - 5}
                            x2={sx + dir * (triH + circR * 2 + 4)} y2={cy + triW / 2 + 5}
                            stroke={supportColor} strokeWidth={2.5} />
                    </g>
                )
            })}

            {/* ─── Distributed Loads (filled area + label INSIDE) ─── */}
            {(distLoads || []).map((dl, i) => {
                const x0 = toX(dl.x_start), x1 = toX(dl.x_end)
                const maxW = Math.max(Math.abs(dl.w_start), Math.abs(dl.w_end)) || 1
                const maxH = 32
                const h0 = (Math.abs(dl.w_start) / maxW) * maxH
                const h1 = (Math.abs(dl.w_end) / maxW) * maxH
                const topY0 = beamTop - h0
                const topY1 = beamTop - h1

                // Label inside the filled area
                const labelX = (x0 + x1) / 2
                const labelInsideY = (beamTop + Math.min(topY0, topY1)) / 2 + 4
                const label = Math.abs(dl.w_start) === Math.abs(dl.w_end)
                    ? `${Math.abs(dl.w_start).toFixed(0)} N/m`
                    : `${Math.abs(dl.w_start).toFixed(0)}→${Math.abs(dl.w_end).toFixed(0)} N/m`

                return (
                    <g key={`dl-${i}`}>
                        <path
                            d={`M ${x0},${beamTop} L ${x0},${topY0} L ${x1},${topY1} L ${x1},${beamTop} Z`}
                            fill={distFill} stroke={distStroke} strokeWidth={1.5} />
                        <line x1={x0} y1={topY0} x2={x1} y2={topY1}
                            stroke={distStroke} strokeWidth={2} />
                        {/* Label inside the area */}
                        <text x={labelX} y={labelInsideY}
                            textAnchor="middle" fontSize="11" fill={distLabelColor}
                            fontFamily={fontFamily} fontWeight="700">
                            {label}
                        </text>
                    </g>
                )
            })}

            {/* ─── Point Load arrows (from beam top up to label row) ─── */}
            {labelItems.filter(l => l.type === 'point').map((lbl) => {
                const pl = pointLoads[lbl.index]
                const beamX = toX(pl.x_position)
                const hs = 6
                const arrowTopY = lbl.labelY + 6

                return (
                    <g key={`pl-arrow-${lbl.index}`}>
                        {/* Arrow shaft from label row down to beam */}
                        <line x1={beamX} y1={arrowTopY} x2={beamX} y2={beamTop - 2}
                            stroke={pointLoadColor} strokeWidth={2} />
                        {/* Arrowhead at beam top */}
                        <polygon
                            points={`${beamX},${beamTop - 2} ${beamX - hs},${beamTop - 2 - hs * 1.6} ${beamX + hs},${beamTop - 2 - hs * 1.6}`}
                            fill={pointLoadColor} />
                    </g>
                )
            })}

            {/* ─── Moment Load arrows (centered on beam axis) ─── */}
            {(momentLoads || []).map((ml, i) => {
                const mx = toX(ml.x_position)
                const r = 12
                const isCCW = ml.moment > 0
                // Arc centered on beam longitudinal axis
                const arcCY = cy

                const startDeg = 200
                const endDeg = isCCW ? -50 : 70
                const saR = (startDeg * Math.PI) / 180
                const eaR = (endDeg * Math.PI) / 180

                const x1 = mx + r * Math.cos(saR)
                const y1 = arcCY - r * Math.sin(saR)
                const x2 = mx + r * Math.cos(eaR)
                const y2 = arcCY - r * Math.sin(eaR)

                const sweepFlag = isCCW ? 1 : 0

                const tangent = isCCW ? eaR + Math.PI / 2 : eaR - Math.PI / 2
                const ahLen = 7
                const ah1x = x2 + ahLen * Math.cos(tangent - 0.5)
                const ah1y = y2 - ahLen * Math.sin(tangent - 0.5)
                const ah2x = x2 + ahLen * Math.cos(tangent + 0.5)
                const ah2y = y2 - ahLen * Math.sin(tangent + 0.5)

                return (
                    <g key={`ml-${i}`}>
                        <path
                            d={`M ${x1},${y1} A ${r},${r} 0 1,${sweepFlag} ${x2},${y2}`}
                            fill="none" stroke={momentColor} strokeWidth={2.5} />
                        <polygon points={`${x2},${y2} ${ah1x},${ah1y} ${ah2x},${ah2y}`} fill={momentColor} />
                    </g>
                )
            })}

            {/* ─── Labels with leader lines (3-row system) ─── */}
            {labelItems.map((lbl, i) => {
                // Safe access to original beam position
                let beamX = lbl.x
                try {
                    if (lbl.type === 'point' && pointLoads[lbl.index]) {
                        beamX = toX(pointLoads[lbl.index].x_position)
                    } else if (lbl.type === 'moment' && lbl.origX) {
                        beamX = lbl.origX
                    }
                } catch (e) {
                    beamX = lbl.x
                }

                return (
                    <g key={`lbl-${i}`}>
                        {/* Label text at assigned row */}
                        <text x={lbl.x} y={lbl.labelY}
                            textAnchor="middle" fontSize="13" fill={lbl.color}
                            fontFamily={fontFamily} fontWeight="700">
                            {lbl.text}
                        </text>
                        {/* Leader line for moment loads (from label down to arc) */}
                        {lbl.type === 'moment' && (
                            <line x1={lbl.x} y1={lbl.labelY + 4} x2={beamX} y2={cy - 14}
                                stroke={lbl.color} strokeWidth={1} strokeDasharray="3,2" opacity={0.5} />
                        )}
                    </g>
                )
            })}

            {/* ─── Dimension line ─── */}
            {sortedPositions.length >= 2 && (
                <g>
                    <line x1={toX(sortedPositions[0])} y1={dimY}
                        x2={toX(sortedPositions[sortedPositions.length - 1])} y2={dimY}
                        stroke={dimColor} strokeWidth={1} />
                    {sortedPositions.map((pos, i) => (
                        <g key={`dim-${i}`}>
                            <line x1={toX(pos)} y1={dimY - 5} x2={toX(pos)} y2={dimY + 5}
                                stroke={dimColor} strokeWidth={1.5} />
                            <line x1={toX(pos)} y1={beamBot + 4} x2={toX(pos)} y2={dimY - 6}
                                stroke={dimColor} strokeWidth={0.5} strokeDasharray="3,3" opacity={0.35} />
                        </g>
                    ))}
                    {sortedPositions.map((pos, i) => {
                        if (i === 0) return null
                        const prev = sortedPositions[i - 1]
                        const segLen = pos - prev
                        if (segLen < length * 0.03) return null
                        const midX = (toX(prev) + toX(pos)) / 2
                        return (
                            <g key={`seg-${i}`}>
                                <polygon points={`${toX(prev) + 2},${dimY} ${toX(prev) + 8},${dimY - 3} ${toX(prev) + 8},${dimY + 3}`}
                                    fill={dimColor} />
                                <polygon points={`${toX(pos) - 2},${dimY} ${toX(pos) - 8},${dimY - 3} ${toX(pos) - 8},${dimY + 3}`}
                                    fill={dimColor} />
                                <text x={midX} y={dimY + 16}
                                    textAnchor="middle" fontSize="11" fill={dimColor}
                                    fontFamily={fontFamily} fontWeight="600">
                                    {segLen.toFixed(segLen % 1 === 0 ? 0 : 2)} {lengthUnit || 'm'}
                                </text>
                            </g>
                        )
                    })}
                </g>
            )}

            {/* ─── Reaction Forces ─── */}
            {reactions && Object.entries(reactions).map(([key, r], idx) => {
                const posMatch = key.match(/x=([\d.]+)/)
                if (!posMatch) return null
                const pos = parseFloat(posMatch[1])
                const rxPos = toX(pos)
                const isLeft = pos <= length / 2

                const ry = r.y
                const showRy = Math.abs(ry) > 0.01
                const rxVal = r.x
                const showRx = Math.abs(rxVal) > 0.01
                const mz = r.m
                const showMz = Math.abs(mz) > 0.01

                const ryArrowLen = 30
                const ryBaseY = dimY - 10
                const ryTipY = ryBaseY - ryArrowLen

                return (
                    <g key={`rxn-${idx}`}>
                        {/* Ry */}
                        {showRy && (
                            <g>
                                {ry > 0 ? (
                                    <>
                                        <line x1={rxPos} y1={ryBaseY} x2={rxPos} y2={ryTipY}
                                            stroke={reactionColor} strokeWidth={2.5} />
                                        <polygon
                                            points={`${rxPos},${ryTipY} ${rxPos - 5},${ryTipY + 10} ${rxPos + 5},${ryTipY + 10}`}
                                            fill={reactionColor} />
                                    </>
                                ) : (
                                    <>
                                        <line x1={rxPos} y1={ryTipY} x2={rxPos} y2={ryBaseY}
                                            stroke={reactionColor} strokeWidth={2.5} />
                                        <polygon
                                            points={`${rxPos},${ryBaseY} ${rxPos - 5},${ryBaseY - 10} ${rxPos + 5},${ryBaseY - 10}`}
                                            fill={reactionColor} />
                                    </>
                                )}
                                {/* Leader line + label below dimension */}
                                <line x1={rxPos} y1={ryBaseY + 2} x2={rxPos} y2={dimY + 28}
                                    stroke={reactionColor} strokeWidth={0.8} strokeDasharray="2,2" />
                                <text x={rxPos} y={dimY + 42}
                                    textAnchor="middle" fontSize="12" fill={reactionColor}
                                    fontFamily={fontFamily} fontWeight="700">
                                    R={fmtForce(ry)}
                                </text>
                            </g>
                        )}

                        {/* Rx */}
                        {showRx && (
                            <g>
                                {(() => {
                                    const hY = cy
                                    const hDir = rxVal > 0 ? 1 : -1
                                    const hLen = 30
                                    const hStart = isLeft ? rxPos - 5 : rxPos + 5
                                    const hEnd = hStart + hDir * hLen
                                    return (
                                        <>
                                            <line x1={hStart} y1={hY} x2={hEnd} y2={hY}
                                                stroke={reactionColor} strokeWidth={2.5} />
                                            <polygon
                                                points={`${hEnd},${hY} ${hEnd - hDir * 10},${hY - 5} ${hEnd - hDir * 10},${hY + 5}`}
                                                fill={reactionColor} />
                                            <text x={isLeft ? hStart - 8 : hStart + 8} y={hY - 10}
                                                textAnchor={isLeft ? 'end' : 'start'} fontSize="12" fill={reactionColor}
                                                fontFamily={fontFamily} fontWeight="700">
                                                Rx={fmtForce(rxVal)}
                                            </text>
                                        </>
                                    )
                                })()}
                            </g>
                        )}

                        {/* Mz */}
                        {showMz && (
                            <g>
                                {(() => {
                                    const mr = 16
                                    const isCCW = mz > 0
                                    // Centered on beam axis
                                    const arcCY = cy

                                    const startDeg = 200
                                    const endDeg = isCCW ? -50 : 70
                                    const saR = (startDeg * Math.PI) / 180
                                    const eaR = (endDeg * Math.PI) / 180

                                    const sx1 = rxPos + mr * Math.cos(saR)
                                    const sy1 = arcCY - mr * Math.sin(saR)
                                    const sx2 = rxPos + mr * Math.cos(eaR)
                                    const sy2 = arcCY - mr * Math.sin(eaR)

                                    const sweepFlag = isCCW ? 1 : 0
                                    const tangent = isCCW ? eaR + Math.PI / 2 : eaR - Math.PI / 2
                                    const ahLen = 7
                                    const ah1x = sx2 + ahLen * Math.cos(tangent - 0.5)
                                    const ah1y = sy2 - ahLen * Math.sin(tangent - 0.5)
                                    const ah2x = sx2 + ahLen * Math.cos(tangent + 0.5)
                                    const ah2y = sy2 - ahLen * Math.sin(tangent + 0.5)

                                    const labelX = isLeft ? rxPos - mr - 12 : rxPos + mr + 12
                                    const labelAnchor = isLeft ? 'end' : 'start'

                                    return (
                                        <>
                                            <path
                                                d={`M ${sx1},${sy1} A ${mr},${mr} 0 1,${sweepFlag} ${sx2},${sy2}`}
                                                fill="none" stroke={reactionColor} strokeWidth={2.5} />
                                            <polygon points={`${sx2},${sy2} ${ah1x},${ah1y} ${ah2x},${ah2y}`} fill={reactionColor} />
                                            <line x1={rxPos + (isLeft ? -mr : mr)} y1={arcCY}
                                                x2={labelX} y2={arcCY}
                                                stroke={reactionColor} strokeWidth={0.8} />
                                            <text x={labelX} y={arcCY + 4}
                                                textAnchor={labelAnchor} fontSize="12" fill={reactionColor}
                                                fontFamily={fontFamily} fontWeight="700">
                                                M={fmtMoment(mz)}
                                            </text>
                                        </>
                                    )
                                })()}
                            </g>
                        )}
                    </g>
                )
            })}

            {/* ─── Total Length ─── */}
            <text x={toX(length / 2)} y={dimY + 34}
                textAnchor="middle" fontSize="12" fill={dimColor}
                fontFamily={fontFamily} fontWeight="600">
                L = {length.toFixed(2)} {lengthUnit || 'm'}
            </text>
        </svg>
    )
}
