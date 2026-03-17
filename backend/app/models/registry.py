from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from app.core.database import Base


class Dimension(Base):
    """
    Physical dimension (e.g., Length, Mass, Voltage).
    """
    __tablename__ = "dimensions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    category = Column(String, nullable=False)  # e.g., 'Mechanical', 'Electrical'

    # Relationships
    units = relationship("Unit", back_populates="dimension", cascade="all, delete-orphan")


class Unit(Base):
    """
    Units associated with a specific dimension (e.g., mm, kg, mV).
    """
    __tablename__ = "units"

    id = Column(Integer, primary_key=True, index=True)
    dimension_id = Column(Integer, ForeignKey("dimensions.id"), nullable=False)
    name = Column(String, nullable=False)  # e.g., 'Millimeter'
    symbol = Column(String, nullable=False)  # e.g., 'mm'
    multiplier_to_si = Column(Float, nullable=False)  # e.g., 1e-3
    is_base_si = Column(Boolean, default=False, nullable=False)

    # Relationships
    dimension = relationship("Dimension", back_populates="units")
