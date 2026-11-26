import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import validate_and_extract_zip, compute_sha256, detect_language, sanitize_relative_path, SecurityValidationError, ALLOWED_EXTENSIONS
from app.database.session import get_db
from app.models.entities import Project, SourceFile
from app.schemas.schemas import UploadResponse, FileUploadResult

router = APIRouter(prefix="/api/projects", tags=["uploads"])

@router.post("/{project_id}/upload", response_model=UploadResponse)
async def upload_files(
    project_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": f"Project '{project_id}' not found."}
        )

    project_storage = settings.STORAGE_DIR / project_id
    project_storage.mkdir(parents=True, exist_ok=True)

    filename = file.filename or "uploaded_file"
    file_bytes = await file.read()
    temp_path = settings.UPLOAD_DIR / f"{project_id}_{filename}"
    temp_path.write_bytes(file_bytes)

    extracted_records = []
    try:
        if filename.lower().endswith(".zip"):
            extracted_info = validate_and_extract_zip(temp_path, project_storage)
            for rel_path, lang, size, content_hash in extracted_info:
                sf = SourceFile(
                    project_id=project_id,
                    relative_path=rel_path,
                    language=lang,
                    content_hash=content_hash,
                    storage_path=str(project_storage / rel_path),
                    file_size=size,
                    analysis_status="pending"
                )
                db.add(sf)
                db.flush()
                extracted_records.append(FileUploadResult(
                    id=sf.id,
                    relative_path=rel_path,
                    language=lang,
                    file_size=size,
                    content_hash=content_hash
                ))
        else:
            # Single file upload
            rel_path = sanitize_relative_path(filename)
            ext = Path(rel_path).suffix.lower()
            if ext not in ALLOWED_EXTENSIONS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"code": "UNSUPPORTED_FILE_TYPE", "message": f"File type {ext} is not supported."}
                )

            dest_file = project_storage / rel_path
            dest_file.parent.mkdir(parents=True, exist_ok=True)
            dest_file.write_bytes(file_bytes)

            content_hash = compute_sha256(file_bytes)
            lang = detect_language(rel_path)
            sf = SourceFile(
                project_id=project_id,
                relative_path=rel_path,
                language=lang,
                content_hash=content_hash,
                storage_path=str(dest_file),
                file_size=len(file_bytes),
                analysis_status="pending"
            )
            db.add(sf)
            db.flush()
            extracted_records.append(FileUploadResult(
                id=sf.id,
                relative_path=rel_path,
                language=lang,
                file_size=len(file_bytes),
                content_hash=content_hash
            ))

        db.commit()
    except SecurityValidationError as sve:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": sve.code, "message": sve.message}
        )
    finally:
        if temp_path.exists():
            temp_path.unlink()

    return UploadResponse(
        project_id=project_id,
        files_extracted=len(extracted_records),
        files=extracted_records
    )
