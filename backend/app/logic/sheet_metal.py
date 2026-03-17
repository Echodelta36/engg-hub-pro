"""
Sheet Metal Logic — Bend Allowance and K-Factor
===============================================
All functions work in SI units (metres, radians).
"""

import math


def bend_allowance(
    bend_radius: float,
    bend_angle_deg: float,
    material_thickness: float,
    k_factor: float = 0.44,
) -> float:
    """
    Calculate bend allowance (BA) for sheet metal.

    Formula:  BA = (R + K * T) * theta
    where theta is the bend angle in radians.

    Args:
        bend_radius:        Inside bend radius (metres).
        bend_angle_deg:     Bend angle in degrees.
        material_thickness: Sheet thickness (metres).
        k_factor:           Neutral axis ratio (default 0.44 for most metals).

    Returns:
        Bend allowance in metres.
    """
    theta = math.radians(bend_angle_deg)
    return (bend_radius + k_factor * material_thickness) * theta


def bend_deduction(
    bend_radius: float,
    bend_angle_deg: float,
    material_thickness: float,
    k_factor: float = 0.44,
) -> float:
    """
    Calculate bend deduction (BD) for sheet metal.

    Formula:  BD = 2 * OSSB - BA
    OSSB (Outside Setback) = tan(theta/2) * (R + T)

    Args:
        Identical to bend_allowance.

    Returns:
        Bend deduction in metres.
    """
    theta = math.radians(bend_angle_deg)
    ba = bend_allowance(bend_radius, bend_angle_deg, material_thickness, k_factor)
    outside_setback = math.tan(theta / 2) * (bend_radius + material_thickness)
    return 2 * outside_setback - ba


def flat_blank_length(
    flange_lengths: list[float],
    bend_allowances: list[float],
) -> float:
    """
    Calculate the total flat blank length.

    Args:
        flange_lengths:  List of flat flange dimensions (metres).
        bend_allowances: List of bend allowances (metres), one less than flanges.

    Returns:
        Total flat blank length in metres.
    """
    return sum(flange_lengths) + sum(bend_allowances)
