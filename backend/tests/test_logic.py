"""
Pytest Test Suite — Logic Layer Validation
==========================================
These tests validate the pure math functions BEFORE the UI is built.
All assertions use known engineering reference problems.
"""

import math
import pytest

# ---------------------------------------------------------------------------
# Unit Converter Tests
# ---------------------------------------------------------------------------
from app.logic.unit_converter import to_si, from_si, validate_unit_for_category


def test_mm_to_m():
    """1000 mm should equal 1.0 m."""
    assert abs(to_si(1000, "mm") - 1.0) < 1e-9


def test_inch_to_m():
    """1 inch = 0.0254 m."""
    assert abs(to_si(1, "inch") - 0.0254) < 1e-9


def test_kn_to_n():
    """5 kN should equal 5000 N."""
    assert abs(to_si(5, "kN") - 5000.0) < 1e-9


def test_psi_to_pa():
    """1 psi ≈ 6894.76 Pa."""
    assert abs(to_si(1, "psi") - 6894.76) < 0.01


def test_from_si_m_to_mm():
    """1 m = 1000 mm."""
    assert abs(from_si(1.0, "mm") - 1000.0) < 1e-9


def test_unit_mismatch_detection():
    """Using 'kg' (mass) for a length field must return False and a message."""
    valid, msg = validate_unit_for_category("kg", "length")
    assert valid is False
    assert "mass" in msg.lower()
    assert "length" in msg.lower()


def test_valid_unit_passes():
    """Using 'mm' for length should pass validation."""
    valid, msg = validate_unit_for_category("mm", "length")
    assert valid is True
    assert msg is None


# ---------------------------------------------------------------------------
# Sheet Metal Tests (Reference problem)
# ---------------------------------------------------------------------------
from app.logic.sheet_metal import bend_allowance, bend_deduction, flat_blank_length


def test_bend_allowance_90deg():
    """
    Reference: 2mm thick steel, 3mm inside radius, 90° bend, K=0.44.
    BA = (R + K*T) * theta = (0.003 + 0.44*0.002) * pi/2
       = 0.003880 * 1.5708 ≈ 0.006094 m
    """
    ba = bend_allowance(
        bend_radius=0.003,
        bend_angle_deg=90,
        material_thickness=0.002,
        k_factor=0.44,
    )
    assert abs(ba - 0.006094) < 1e-5, f"Expected ~0.006094, got {ba}"


def test_flat_blank_length():
    """
    Two 50mm flanges with one 90° bend (BA≈6.094mm).
    Total = 50 + 50 + 6.094 = 106.094 mm = 0.106094 m
    """
    ba = bend_allowance(0.003, 90, 0.002, 0.44)
    total = flat_blank_length(
        flange_lengths=[0.050, 0.050],
        bend_allowances=[ba],
    )
    assert abs(total - 0.106094) < 1e-5, f"Expected ~0.106094 m, got {total}"


# ---------------------------------------------------------------------------
# Beam Solver Integration Tests
# ---------------------------------------------------------------------------
# NOTE: These tests use the real indeterminatebeam library.
# Run after: pip install -r requirements.txt

try:
    from app.logic.beam_solver import solve_beam, SupportInput, PointLoadInput

    def test_simply_supported_midpoint_load():
        """
        Reference: Simply-supported beam, 4 m span, 10 kN midpoint load.
        Reactions = 5000 N each.
        Max moment  = P*L/4 = 10000*4/4 = 10,000 N·m
        """
        result = solve_beam(
            length=4.0,
            supports=[
                SupportInput(x_position=0.0, support_type="pinned"),
                SupportInput(x_position=4.0, support_type="roller_y"),
            ],
            point_loads=[
                PointLoadInput(x_position=2.0, force=-10_000, angle=90),
            ],
        )
        assert abs(result.max_moment - 10_000) < 50, (
            f"Max moment should be ~10,000 N·m, got {result.max_moment}"
        )
        # Both reactions should be 5 kN
        for node, rxn in result.reactions.items():
            if abs(rxn["y"]) > 100:                # skip near-zero reactions
                assert abs(abs(rxn["y"]) - 5000) < 50

    def test_cantilever_tip_load():
        """
        Reference: Cantilever, 2 m, 1 kN tip downward load.
        Fixed-end moment = P * L = 1000 * 2 = 2000 N·m
        """
        result = solve_beam(
            length=2.0,
            supports=[SupportInput(x_position=0.0, support_type="fixed")],
            point_loads=[PointLoadInput(x_position=2.0, force=-1000, angle=90)],
        )
        assert abs(result.max_moment - 2000) < 20, (
            f"Fixed-end moment should be ~2000 N·m, got {result.max_moment}"
        )

except ImportError:
    pytest.skip(
        "indeterminatebeam not installed — skipping beam integration tests",
        allow_module_level=True,
    )
