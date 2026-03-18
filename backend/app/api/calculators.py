"""
Beam Calculator API Router
==========================
POST /api/calculators/beam/solve  — Solve an indeterminate beam
GET  /api/calculators/beam/units  — List supported units for the beam module
"""

from fastapi import APIRouter, HTTPException

from app.schemas.beam import BeamSolveRequest, BeamResultsSchema
from app.logic import beam_solver as bs
from app.logic.unit_converter import to_si, from_si, validate_unit_for_category

router = APIRouter(prefix="/api/calculators", tags=["Calculators"])


@router.get("/beam/units")
def get_supported_units():
    """Return all supported unit categories and their symbols."""
    from app.logic.unit_converter import UNIT_CATEGORIES
    return {cat: list(units.keys()) for cat, units in UNIT_CATEGORIES.items()}


@router.post("/beam/solve", response_model=BeamResultsSchema)
def solve_beam(payload: BeamSolveRequest):
    print("DEBUG: ROUTER HIT")
    """
    Solve an indeterminate beam using the indeterminatebeam library.

    Inputs can be in any supported unit; they are converted to SI internally.
    Results are returned in SI with the option to specify a preferred deflection unit.
    """
    # --- Validate and convert length ---
    valid, msg = validate_unit_for_category(payload.length_unit, "length")
    if not valid:
        raise HTTPException(status_code=400, detail={"error": "UNIT_MISMATCH", "message": msg})

    length_si = to_si(payload.length, payload.length_unit)

    # --- Convert supports ---
    supports_si: list[bs.SupportInput] = []
    for s in payload.supports:
        valid, msg = validate_unit_for_category(s.x_unit, "length")
        if not valid:
            raise HTTPException(status_code=400, detail={"error": "UNIT_MISMATCH", "message": msg})
        supports_si.append(bs.SupportInput(
            x_position=to_si(s.x_position, s.x_unit),
            support_type=s.support_type,
        ))

    # --- Convert point loads ---
    point_loads_si: list[bs.PointLoadInput] = []
    for pl in (payload.point_loads or []):
        valid, msg = validate_unit_for_category(pl.force_unit, "force")
        if not valid:
            raise HTTPException(status_code=400, detail={"error": "UNIT_MISMATCH", "message": msg})
        point_loads_si.append(bs.PointLoadInput(
            x_position=to_si(pl.x_position, pl.x_unit),
            force=to_si(pl.force, pl.force_unit),
            angle=pl.angle,
        ))

    # --- Convert moment loads ---
    moment_loads_si: list[bs.MomentLoadInput] = []
    for ml in (payload.moment_loads or []):
        valid, msg = validate_unit_for_category(ml.x_unit, "length")
        if not valid:
            raise HTTPException(status_code=400, detail={"error": "UNIT_MISMATCH", "message": msg})
        # Moment is in N·m by default; convert position only
        moment_loads_si.append(bs.MomentLoadInput(
            x_position=to_si(ml.x_position, ml.x_unit),
            moment=ml.moment,  # Already in N·m
        ))

    # --- Convert distributed loads ---
    dist_loads_si: list[bs.DistributedLoadInput] = []
    for dl in (payload.distributed_loads or []):
        dist_loads_si.append(bs.DistributedLoadInput(
            x_start=to_si(dl.x_start, dl.position_unit),
            x_end=to_si(dl.x_end, dl.position_unit),
            w_start=dl.w_start,   # N/m assumed for now (can be extended)
            w_end=dl.w_end,
            angle=dl.angle,
        ))

    # --- Member properties ---
    props_si = None
    if payload.properties:
        props_si = bs.MemberProperties(
            E=payload.properties.E,
            I=payload.properties.I,
            A=payload.properties.A,
        )

    # --- Run solver ---
    try:
        result = bs.solve_beam(
            length_si, supports_si, point_loads_si,
            moment_loads_si, dist_loads_si, props_si,
        )
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    # --- Convert deflection to requested unit ---
    defl_unit = payload.result_unit
    valid, msg = validate_unit_for_category(defl_unit, "length")
    if not valid:
        defl_unit = "mm"  # safe fallback

    deflection_converted = [from_si(d, defl_unit) for d in result.deflection]
    max_defl_converted = from_si(result.max_deflection, defl_unit)

    return BeamResultsSchema(
        x=result.x,
        shear_force=result.shear_force,
        bending_moment=result.bending_moment,
        deflection=deflection_converted,
        normal_force=result.normal_force,
        max_shear=result.max_shear,
        max_moment=result.max_moment,
        max_deflection=max_defl_converted,
        reactions=result.reactions,
        result_units={
            "x": "m",
            "shear_force": "N",
            "bending_moment": "N·m",
            "deflection": defl_unit,
            "normal_force": "N",
        },
    )
