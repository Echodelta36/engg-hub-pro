"""
Materials API Router
====================
GET  /api/materials/           — List all materials (with search & category filter)
GET  /api/materials/{id}       — Get a single material by ID
POST /api/materials/           — Create a new material (admin)
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.database import get_db
from app.models.material import Material
from app.schemas.material import MaterialCreate, MaterialResponse

router = APIRouter(prefix="/api/materials", tags=["Materials"])


@router.get("/", response_model=list[MaterialResponse])
def list_materials(
    search: str | None = Query(None, description="Search by name, grade, or category"),
    category: str | None = Query(None, description="Filter by category (e.g. 'Steel')"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
):
    """Return a paginated list of materials, with optional search and category filter."""
    q = db.query(Material)
    if category:
        q = q.filter(Material.category.ilike(f"%{category}%"))
    if search:
        q = q.filter(
            or_(
                Material.name.ilike(f"%{search}%"),
                Material.grade.ilike(f"%{search}%"),
                Material.category.ilike(f"%{search}%"),
            )
        )
    return q.offset(skip).limit(limit).all()


@router.get("/{material_id}", response_model=MaterialResponse)
def get_material(material_id: int, db: Session = Depends(get_db)):
    """Return a single material by its ID."""
    material = db.query(Material).filter(Material.id == material_id).first()
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    return material


@router.post("/", response_model=MaterialResponse, status_code=201)
def create_material(payload: MaterialCreate, db: Session = Depends(get_db)):
    """Create a new material record (all values must be in SI units)."""
    material = Material(**payload.model_dump())
    db.add(material)
    db.commit()
    db.refresh(material)
    return material
