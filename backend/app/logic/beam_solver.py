"""
Beam Solver — Logic Layer (Decoupled from API Routes)
=====================================================
This module wraps the `indeterminatebeam` library and exposes
pure functions that accept/return SI-unit values only.

All types of supports, loads, and member properties expected by
`indeterminatebeam` are handled here.
"""

from dataclasses import dataclass
from typing import Literal

import numpy as np
from indeterminatebeam import Beam, Support, PointLoadV, PointLoadH, PointLoad, PointTorque
from indeterminatebeam import TrapezoidalLoadV, UDLV


# ---------------------------------------------------------------------------
# Data classes for clean I/O
# ---------------------------------------------------------------------------

@dataclass
class SupportInput:
    """Define a structural support condition."""
    x_position: float           # metres
    support_type: Literal["fixed", "pinned", "roller_x", "roller_y"]


@dataclass
class PointLoadInput:
    x_position: float           # metres
    force: float                # Newtons (positive = upward)
    angle: float = 90.0         # degrees (90 = vertical)


@dataclass
class MomentLoadInput:
    x_position: float           # metres
    moment: float               # N·m (positive = CCW)


@dataclass
class DistributedLoadInput:
    x_start: float              # metres
    x_end: float                # metres
    w_start: float              # N/m at x_start
    w_end: float                # N/m at x_end (same as w_start for UDL)
    angle: float = 90.0         # degrees (90 = vertical)


@dataclass
class MemberProperties:
    """Cross-section and material properties."""
    E: float = 200e9            # Young's Modulus (Pa)   — default: steel
    I: float = 8.333e-6         # Second moment of area (m⁴)
    A: float = 0.01             # Cross-sectional area (m²)


@dataclass
class BeamResults:
    """Aggregated results returned to the API."""
    x: list[float]
    shear_force: list[float]
    bending_moment: list[float]
    deflection: list[float]
    normal_force: list[float]
    max_shear: float
    max_moment: float
    max_deflection: float
    reactions: dict            # { "x=0.000": {"x": ..., "y": ..., "m": ... } }


# ---------------------------------------------------------------------------
# Support type → fixed tuple mapping
# indeterminatebeam.Support(coord, fixed=(dx, dy, rot))
#   1 = degree of freedom is FIXED (restrained)
#   0 = degree of freedom is FREE
# ---------------------------------------------------------------------------
_FIXED_TUPLES = {
    "fixed":    (1, 1, 1),   # restrain x, y, and rotation
    "pinned":   (1, 1, 0),   # restrain x, y; rotation free
    "roller_y": (0, 1, 0),   # restrain y only (vertical roller)
    "roller_x": (1, 0, 0),   # restrain x only (horizontal roller)
}


# ---------------------------------------------------------------------------
# Pure solver function
# ---------------------------------------------------------------------------

def solve_beam(
    length: float,
    supports: list[SupportInput],
    point_loads: list[PointLoadInput] | None = None,
    moment_loads: list[MomentLoadInput] | None = None,
    distributed_loads: list[DistributedLoadInput] | None = None,
    properties: MemberProperties | None = None,
) -> BeamResults:
    """
    Solve a beam using the indeterminatebeam library.

    All inputs are in SI units (m, N, Pa, m⁴, m²).
    All outputs are in SI units.
    """
    props = properties or MemberProperties()
    beam = Beam(length, E=props.E, I=props.I, A=props.A)

    # --- Apply supports ---
    support_objects = []
    for sup in supports:
        fixed_tuple = _FIXED_TUPLES[sup.support_type]
        support_objects.append(Support(sup.x_position, fixed=fixed_tuple))
    if support_objects:
        beam.add_supports(*support_objects)

    # --- Apply point loads ---
    load_objects = []
    for load in (point_loads or []):
        if load.angle == 90.0:
            load_objects.append(PointLoadV(load.force, load.x_position))
        elif load.angle == 0.0:
            load_objects.append(PointLoadH(load.force, load.x_position))
        else:
            load_objects.append(PointLoad(load.force, load.x_position, angle=load.angle))

    # --- Apply moment loads ---
    for ml in (moment_loads or []):
        load_objects.append(PointTorque(ml.moment, ml.x_position))

    # --- Apply distributed loads ---
    for dl in (distributed_loads or []):
        span = (dl.x_start, dl.x_end)
        if abs(dl.w_start - dl.w_end) < 1e-9:
            # Uniform distributed load
            load_objects.append(UDLV(dl.w_start, span))
        else:
            # Trapezoidal load
            load_objects.append(TrapezoidalLoadV((dl.w_start, dl.w_end), span))

    if load_objects:
        beam.add_loads(*load_objects)

    beam.analyse()

    # --- Extract results ---
    num_points = 201
    x_coords = np.linspace(0, length, num_points).tolist()

    sf = beam.get_shear_force(*x_coords)
    bm = beam.get_bending_moment(*x_coords)
    defl = beam.get_deflection(*x_coords)

    # Try to get normal force; not all versions support it
    try:
        nf = beam.get_normal_force(*x_coords)
        normal_force_list = [float(v) for v in nf]
    except Exception:
        normal_force_list = [0.0] * len(x_coords)

    # Extract reactions at each support coordinate
    reactions: dict = {}
    for sup in supports:
        rxn = beam.get_reaction(sup.x_position)
        label = f"x={sup.x_position:.3f}"
        if rxn is not None:
            reactions[label] = {
                "x": float(rxn[0]),
                "y": float(rxn[1]),
                "m": float(rxn[2]),
            }

    return BeamResults(
        x=x_coords,
        shear_force=[float(v) for v in sf],
        bending_moment=[float(v) for v in bm],
        deflection=[float(v) for v in defl],
        normal_force=normal_force_list,
        max_shear=float(max(abs(v) for v in sf)),
        max_moment=float(max(abs(v) for v in bm)),
        max_deflection=float(max(abs(v) for v in defl)),
        reactions=reactions,
    )
