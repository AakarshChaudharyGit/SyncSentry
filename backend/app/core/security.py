import os
import zipfile
import hashlib
from pathlib import Path
from typing import List, Tuple
from fastapi import HTTPException, UploadFile

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB per file
MAX_TOTAL_EXTRACTED_SIZE = 50 * 1024 * 1024  # 50 MB total extracted
MAX_FILE_COUNT = 100
ALLOWED_EXTENSIONS = {".py", ".js", ".ts", ".jsx", ".tsx", ".json", ".md", ".txt"}

class SecurityValidationError(Exception):
    def __init__(self, message: str, code: str = "SECURITY_VIOLATION"):
        self.message = message
        self.code = code
        super().__init__(message)


def compute_sha256(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def detect_language(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext == ".py":
        return "python"
    elif ext in [".js", ".jsx"]:
        return "javascript"
    elif ext in [".ts", ".tsx"]:
        return "typescript"
    elif ext == ".json":
        return "json"
    return "text"


def sanitize_relative_path(path_str: str) -> str:
    # Normalize path separators
    normalized = os.path.normpath(path_str).replace("\\", "/")
    # Reject absolute paths or paths escaping directory
    if os.path.isabs(normalized) or normalized.startswith("../") or "/../" in normalized:
        raise SecurityValidationError(f"Path traversal detected in file path: {path_str}")
    return normalized


def validate_and_extract_zip(zip_path: Path, target_dir: Path) -> List[Tuple[str, str, int, str]]:
    """
    Safely inspects and extracts a zip archive.
    Returns list of (relative_path, language, file_size, content_hash)
    """
    extracted_files = []
    total_size = 0
    file_count = 0

    if not zipfile.is_zipfile(zip_path):
        raise SecurityValidationError("Invalid ZIP file format.", "INVALID_ARCHIVE")

    with zipfile.ZipFile(zip_path, "r") as archive:
        for member in archive.infolist():
            # Check symlinks or special files
            if member.is_dir():
                continue
            
            # Path safety check
            rel_path = sanitize_relative_path(member.filename)
            ext = Path(rel_path).suffix.lower()
            if ext not in ALLOWED_EXTENSIONS:
                continue

            file_count += 1
            if file_count > MAX_FILE_COUNT:
                raise SecurityValidationError(f"Archive exceeds maximum file count ({MAX_FILE_COUNT}).", "ARCHIVE_LIMIT_EXCEEDED")

            if member.file_size > MAX_FILE_SIZE:
                raise SecurityValidationError(f"File {rel_path} exceeds maximum file size limit.", "FILE_TOO_LARGE")

            total_size += member.file_size
            if total_size > MAX_TOTAL_EXTRACTED_SIZE:
                raise SecurityValidationError("Archive total uncompressed size exceeds limit.", "ARCHIVE_BOMB_DETECTED")

            # Extract safely
            dest_file = target_dir / rel_path
            dest_file.parent.mkdir(parents=True, exist_ok=True)
            
            # Ensure resolved path is inside target_dir
            if not dest_file.resolve().is_relative_to(target_dir.resolve()):
                raise SecurityValidationError(f"Path traversal attempt: {rel_path}")

            content = archive.read(member)
            dest_file.write_bytes(content)

            file_hash = compute_sha256(content)
            lang = detect_language(rel_path)
            extracted_files.append((rel_path, lang, len(content), file_hash))

    return extracted_files
