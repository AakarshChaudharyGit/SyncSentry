from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.repositories.repos import ProjectRepository
from app.schemas.schemas import ProjectCreate, ProjectResponse, ProjectDetailResponse, ProjectListResponse

router = APIRouter(prefix="/api/projects", tags=["projects"])

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    repo = ProjectRepository(db)
    project = repo.create(data)
    counts = repo.get_with_counts(project)
    return ProjectResponse(**counts)

@router.get("", response_model=ProjectListResponse)
def list_projects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    repo = ProjectRepository(db)
    projects = repo.list(skip=skip, limit=limit)
    items = [ProjectResponse(**repo.get_with_counts(p)) for p in projects]
    return ProjectListResponse(items=items, total=repo.count())

@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    repo = ProjectRepository(db)
    project = repo.get(project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )
    counts = repo.get_with_counts(project)
    counts["source_files"] = project.source_files
    return ProjectDetailResponse(**counts)

@router.delete("/{project_id}", status_code=status.HTTP_200_OK)
def delete_project(project_id: str, db: Session = Depends(get_db)):
    repo = ProjectRepository(db)
    success = repo.delete(project_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )
    return {"message": f"Project {project_id} deleted successfully."}
