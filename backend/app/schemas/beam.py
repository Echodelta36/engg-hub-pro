"""Pydantic schemas for the Beam Calculator API."""

from pydantic import BaseModel, Field
from typing import Literal


class SupportSchema(BaseModel):
    x_position: float = Field(..., description="Position along beam (in user units)")
    x_unit: str = Field("m", description="Unit of x_position")
    support_type: Literal["fixed", "pinned", "roller_x", "roller_y"] = "pinned"


class PointLoadSchema(BaseModel):
    x_position: float
    x_unit: str = "m"
    force: float
    force_unit: str = "N"
    angle: float = Field(90.0, description="Degrees from horizontal (90=vertical)")


class MomentLoadSchema(BaseModel):
    x_position: float
    x_unit: str = "m"
    moment: float = Field(..., description="Moment value (positive = CCW)")
    moment_unit: str = "N·m"


class DistributedLoadSchema(BaseModel):
    x_start: float
    x_end: float
    position_unit: str = "m"
    w_start: float
    w_end: float
    load_unit: str = "N/m"
    angle: float = 90.0


class MemberPropertiesSchema(BaseModel):
    E: float = Field(200e9, description="Young's Modulus (Pa)")
    E_unit: str = "Pa"
    I: float = Field(8.333e-6, description="Second moment of area (m⁴)")
    A: float = Field(0.01, description="Cross-sectional area (m²)")


class SteppedSectionSchema(BaseModel):
    """A cross-section segment for stepped beams."""
    x_start: float = Field(..., description="Start position (m)")
    x_end: float = Field(..., description="End position (m)")
    E: float = Field(200e9, description="Young's Modulus (Pa)")
    I: float = Field(8.333e-6, description="Second moment of area (m⁴)")
    A: float = Field(0.01, description="Cross-sectional area (m²)")


class BeamSolveRequest(BaseModel):
    length: float = Field(..., description="Beam length in length_unit")
    length_unit: str = Field("m", description="Unit for beam length and positions")
    supports: list[SupportSchema]
    point_loads: list[PointLoadSchema] | None = None
    moment_loads: list[MomentLoadSchema] | None = None
    distributed_loads: list[DistributedLoadSchema] | None = None
    properties: MemberPropertiesSchema | None = None
    stepped_sections: list[SteppedSectionSchema] | None = None
    result_unit: str = Field("mm", description="Unit for deflection output")


class BeamResultsSchema(BaseModel):
    x: list[float]
    shear_force: list[float]
    bending_moment: list[float]
    deflection: list[float]
    normal_force: list[float]
    max_shear: float
    max_moment: float
    max_deflection: float
    reactions: dict
    result_units: dict  # describes what unit each field is in
