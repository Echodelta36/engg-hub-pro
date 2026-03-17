from typing import List, Optional, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime

from app.core.database import get_db
from app.models.project import Project, Calculation

router = APIRouter(prefix="/api/projects", tags=["projects"])

# Pydantic Schemas
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectListOutput(BaseModel):
    id: int
    name: str
    description: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class CalculationOutput(BaseModel):
    id: int
    name: str
    calc_type: str
    created_at: datetime
    input_data: Any
    results: Any

    class Config:
        from_attributes = True

class ProjectDetailOutput(ProjectListOutput):
    calculations: List[CalculationOutput]

@router.get("/", response_model=List[ProjectListOutput])
def get_projects(db: Session = Depends(get_db)):
    """List all projects for the dashboard."""
    return db.query(Project).order_by(Project.created_at.desc()).all()

@router.post("/", response_model=ProjectListOutput)
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    """Create a new project."""
    proj = Project(name=data.name, description=data.description)
    db.add(proj)
    db.commit()
    db.refresh(proj)
    return proj

@router.get("/{project_id}", response_model=ProjectDetailOutput)
def get_project(project_id: int, db: Session = Depends(get_db)):
    """Get a single project with its calculations."""
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    return proj
