"""
Unit Intelligence Engine — Base-SI Strategy
==========================================
All internal calculations are performed in SI units.
This module handles conversion between user-facing units and SI.

Supported unit categories:
  - length:  m, mm, cm, km, inch, ft
  - force:   N, kN, MN, lbf, kip
  - pressure: Pa, kPa, MPa, GPa, psi, ksi
  - mass:    kg, g, tonne, lb
  - moment:  N·m, kN·m, lbf·ft, lbf·in
"""

from typing import Union

# ---------------------------------------------------------------------------
# Conversion maps: { 'unit_symbol': multiplier_to_SI }
# ---------------------------------------------------------------------------

LENGTH_TO_SI: dict[str, float] = {
    "nm": 1e-9,
    "um": 1e-6,
    "µm": 1e-6,
    "mm": 1e-3,
    "cm": 1e-2,
    "m": 1.0,
    "km": 1e3,
    "mil": 0.0000254,
    "inch": 0.0254,
    "in": 0.0254,
    "ft": 0.3048,
}

FORCE_TO_SI: dict[str, float] = {
    "N": 1.0,
    "kN": 1e3,
    "MN": 1e6,
    "lbf": 4.44822,
    "kip": 4448.22,
}

PRESSURE_TO_SI: dict[str, float] = {
    "Pa": 1.0,
    "kPa": 1e3,
    "MPa": 1e6,
    "GPa": 1e9,
    "psi": 6894.76,
    "ksi": 6.89476e6,
}

MASS_TO_SI: dict[str, float] = {
    "mg": 1e-6,
    "g": 1e-3,
    "kg": 1.0,
    "tonne": 1e3,
    "oz": 0.0283495,
    "lb": 0.453592,
}

DENSITY_TO_SI: dict[str, float] = {
    "kg/m³": 1.0,
    "g/cm³": 1e3,
    "lb/ft³": 16.0185,
    "lb/in³": 27679.9,
}

MOMENT_TO_SI: dict[str, float] = {
    "N·m": 1.0,
    "N*m": 1.0,
    "kN·m": 1e3,
    "kN*m": 1e3,
    "lbf·ft": 1.35582,
    "lbf*ft": 1.35582,
    "lbf·in": 0.112985,
    "lbf*in": 0.112985,
}

TEMPERATURE_TO_SI: dict[str, float] = {
    "K": 1.0,
    "C": 1.0,
    "F": 5.0/9.0, # Note: using delta conversion factor (1°F = 5/9 K)
}

VOLTAGE_TO_SI: dict[str, float] = {
    "mV": 1e-3,
    "V": 1.0,
    "kV": 1e3,
}

THERMAL_EXPANSION_TO_SI: dict[str, float] = {
    "1/K": 1.0,
    "1/C": 1.0,
    "1/F": 1.8,
    "µm/m·K": 1e-6,
    "×10⁻⁶/K": 1e-6,
    "×10⁻⁶/°F": 1.8e-6,
}

THERMAL_CONDUCTIVITY_TO_SI: dict[str, float] = {
    "W/m·K": 1.0,
    "BTU/h·ft·°F": 1.73073,
}

# Master category map: category name -> conversion dict
UNIT_CATEGORIES: dict[str, dict[str, float]] = {
    "length": LENGTH_TO_SI,
    "force": FORCE_TO_SI,
    "pressure": PRESSURE_TO_SI,
    "mass": MASS_TO_SI,
    "density": DENSITY_TO_SI,
    "moment": MOMENT_TO_SI,
    "temperature": TEMPERATURE_TO_SI,
    "voltage": VOLTAGE_TO_SI,
    "thermal_expansion": THERMAL_EXPANSION_TO_SI,
    "thermal_conductivity": THERMAL_CONDUCTIVITY_TO_SI,
}

# Reverse map: symbol -> category name (used for mismatch detection)
_SYMBOL_TO_CATEGORY: dict[str, str] = {
    symbol: category
    for category, symbols in UNIT_CATEGORIES.items()
    for symbol in symbols
}


def get_unit_category(unit: str) -> str | None:
    """Return the category name for a given unit symbol, or None if unknown."""
    return _SYMBOL_TO_CATEGORY.get(unit)


def to_si(value: float, unit: str) -> float:
    """
    Convert a value from the given unit to its SI equivalent.

    Args:
        value: The numeric value in user units.
        unit:  The unit symbol (e.g. 'mm', 'kN', 'psi').

    Returns:
        The value converted to SI.

    Raises:
        ValueError: If the unit is unknown.
    """
    category = _SYMBOL_TO_CATEGORY.get(unit)
    if category is None:
        raise ValueError(f"Unknown unit: '{unit}'. Check supported units.")
    return value * UNIT_CATEGORIES[category][unit]


def from_si(value_si: float, target_unit: str) -> float:
    """
    Convert a value from SI back to the target unit.

    Args:
        value_si:    The numeric value in SI.
        target_unit: The desired output unit symbol.

    Returns:
        The value in the target unit.

    Raises:
        ValueError: If the unit is unknown.
    """
    category = _SYMBOL_TO_CATEGORY.get(target_unit)
    if category is None:
        raise ValueError(f"Unknown unit: '{target_unit}'. Check supported units.")
    return value_si / UNIT_CATEGORIES[category][target_unit]


def validate_unit_for_category(unit: str, expected_category: str) -> tuple[bool, str | None]:
    """
    Check whether a unit belongs to the expected category.

    Returns:
        (True, None) if the unit is valid for the category.
        (False, suggestion_message) if there is a mismatch.
    """
    actual_category = _SYMBOL_TO_CATEGORY.get(unit)
    if actual_category is None:
        return False, f"Unit '{unit}' is not recognized. Expected a {expected_category} unit."
    if actual_category != expected_category:
        valid = list(UNIT_CATEGORIES[expected_category].keys())
        return False, (
            f"Unit '{unit}' is a {actual_category} unit, but a {expected_category} unit is required. "
            f"Valid options: {valid}"
        )
    return True, None
