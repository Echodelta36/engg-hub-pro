"""Pydantic schemas for Material API endpoints."""

from pydantic import BaseModel, Field


class MaterialBase(BaseModel):
    name: str = Field(..., example="Structural Steel")
    category: str = Field(..., example="Steel")
    grade: str | None = Field(None, example="ASTM A36")
    description: str | None = None

    # Mechanical (SI)
    density: float | None = Field(None, description="kg/m³")
    youngs_modulus: float | None = Field(None, description="Pa")
    yield_strength: float | None = Field(None, description="Pa")
    ultimate_tensile_strength: float | None = Field(None, description="Pa")
    poissons_ratio: float | None = None
    shear_modulus: float | None = Field(None, description="Pa")

    # Thermal (SI)
    thermal_expansion: float | None = Field(None, description="1/K")
    thermal_conductivity: float | None = Field(None, description="W/(m·K)")

    standard: str | None = None
    notes: str | None = None


class MaterialCreate(MaterialBase):
    """Schema for creating a new material record."""
    pass


class MaterialResponse(MaterialBase):
    """Schema for API responses — includes the database ID."""
    id: int

    class Config:
        from_attributes = True
