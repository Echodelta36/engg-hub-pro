from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel

from app.core.database import get_db
from app.models.registry import Dimension

router = APIRouter(prefix="/api/dimensions", tags=["dimensions"])

# Pydantic schemas for serialization
class UnitSchema(BaseModel):
    id: int
    name: str
    symbol: str
    multiplier_to_si: float
    is_base_si: bool

    class Config:
        from_attributes = True

class DimensionSchema(BaseModel):
    id: int
    name: str
    category: str
    units: List[UnitSchema]

    class Config:
        from_attributes = True

@router.get("/", response_model=List[DimensionSchema])
def get_all_dimensions(db: Session = Depends(get_db)):
    """
    Returns the Global Parameter Registry: all dimensions and their nested units.
    """
    return db.query(Dimension).options(joinedload(Dimension.units)).all()
