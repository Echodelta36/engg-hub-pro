"""SQLAlchemy ORM models for Material Data Sheets."""

from sqlalchemy import Column, Float, Integer, String, Text
from app.core.database import Base


class Material(Base):
    __tablename__ = "materials"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, index=True)
    category = Column(String(60), nullable=False)          # e.g. "Steel", "Aluminium", "CF"
    grade = Column(String(60), nullable=True)              # e.g. "SS304", "6061-T6"
    description = Column(Text, nullable=True)

    # Mechanical Properties (all stored in SI units)
    density = Column(Float, nullable=True)                  # kg/m³
    youngs_modulus = Column(Float, nullable=True)           # Pa
    yield_strength = Column(Float, nullable=True)           # Pa
    ultimate_tensile_strength = Column(Float, nullable=True)# Pa
    poissons_ratio = Column(Float, nullable=True)           # dimensionless
    shear_modulus = Column(Float, nullable=True)            # Pa

    # Thermal Properties (SI)
    thermal_expansion = Column(Float, nullable=True)        # 1/K
    thermal_conductivity = Column(Float, nullable=True)     # W/(m·K)

    # Source / reference
    standard = Column(String(60), nullable=True)           # e.g. "ASTM A36"
    notes = Column(Text, nullable=True)
