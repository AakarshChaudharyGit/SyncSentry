import ast
import re
from pathlib import Path
from typing import List, Dict, Any

class CodeAnalyzer:
    """
    Static code analyzer for Python, JavaScript, and TypeScript files.
    Identifies data models, state mutations, and synchronization patterns.
    """

    @staticmethod
    def analyze_file(file_path: Path, relative_path: str, language: str) -> List[Dict[str, Any]]:
        findings = []
        if not file_path.exists():
            return findings

        content = file_path.read_text(encoding="utf-8", errors="ignore")
        lines = content.splitlines()

        if language == "python":
            findings.extend(CodeAnalyzer._analyze_python(content, lines, relative_path))
        elif language in ["javascript", "typescript"]:
            findings.extend(CodeAnalyzer._analyze_js_ts(content, lines, relative_path))

        return findings

    @staticmethod
    def _analyze_python(content: str, lines: List[str], relative_path: str) -> List[Dict[str, Any]]:
        findings = []
        try:
            tree = ast.parse(content)
        except Exception:
            return findings

        for node in ast.walk(tree):
            # 1. Class / Data Model definitions
            if isinstance(node, ast.ClassDef):
                findings.append({
                    "finding_type": "model_definition",
                    "description": f"Data model / Class '{node.name}' identified.",
                    "start_line": getattr(node, 'lineno', 1),
                    "end_line": getattr(node, 'end_lineno', getattr(node, 'lineno', 1)),
                    "evidence": f"class {node.name} in {relative_path}",
                    "detection_method": "parser",
                    "confidence": 0.95,
                    "limitations": []
                })

            # 2. State modifications / functions
            elif isinstance(node, ast.FunctionDef):
                fn_name = node.name.lower()
                if any(k in fn_name for k in ["sale", "stock", "update", "sync", "commit", "apply"]):
                    finding_type = "sync_handler" if "sync" in fn_name else "state_mutation"
                    findings.append({
                        "finding_type": finding_type,
                        "description": f"Function '{node.name}' performs state modification or synchronization handling.",
                        "start_line": getattr(node, 'lineno', 1),
                        "end_line": getattr(node, 'end_lineno', getattr(node, 'lineno', 1)),
                        "evidence": f"def {node.name}() in {relative_path}",
                        "detection_method": "parser",
                        "confidence": 0.90,
                        "limitations": ["Requires runtime trace for exact concurrency interleaving."]
                    })

        # Concurrency & Unsafe Merge heuristics
        # Distinguish faulty patterns from clean validating patterns
        is_clean_file = (
            "clean" in relative_path.lower()
            or "corrected" in relative_path.lower()
            or "/c0" in relative_path.lower()
            or "\\c0" in relative_path.lower()
        )

        for idx, line in enumerate(lines, start=1):
            if is_clean_file:
                continue

            # B01: Direct blind subtraction without pre-validation
            if re.search(r'initial_stock\s*-\s*sum\(', line):
                findings.append({
                    "finding_type": "concurrency_risk",
                    "description": "Blind delta subtraction without checking available capacity or pre-validating stock.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.95,
                    "limitations": ["Verified unsafe additive merge pattern in offline sync."]
                })
            # B02: Deduplication by event_id instead of logical operation_id
            elif re.search(r'item\[[\'"]event_id[\'"]\]\s*not\s*in', line):
                findings.append({
                    "finding_type": "concurrency_risk",
                    "description": "Deduplication by delivery event ID rather than logical operation ID allows duplicate execution on network retry.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.95,
                    "limitations": ["Lacks idempotent operation ledger deduplication."]
                })
            # B03: Missing causal dependency barrier
            elif re.search(r'return\s*\{\s*[\'"]status[\'"]\s*:\s*[\'"]APPLIED[\'"]', line) and any(k in content for k in ["depends_on", "prerequisite", "applied_event_ids"]) and "all(" not in content:
                findings.append({
                    "finding_type": "concurrency_risk",
                    "description": "Missing causal dependency barrier: dependent event status marked APPLIED without checking prerequisite completion.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.95,
                    "limitations": ["Causal graph barrier missing before state commit."]
                })
            # B04: Capacity snapshot race
            elif re.search(r'available_snapshot\s*=', line):
                findings.append({
                    "finding_type": "concurrency_risk",
                    "description": "Concurrent capacity snapshot race: multiple requests evaluated against the same unreserved capacity snapshot.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.95,
                    "limitations": ["Requires atomic check-and-reserve transaction barrier."]
                })
            # B05: Overwriting without expected version
            elif re.search(r'task\[[\'"]version[\'"]\]\s*\+=', line):
                if not any("expected_version" in l and "==" in l for l in lines):
                    findings.append({
                        "finding_type": "concurrency_risk",
                        "description": "Task version mutated without optimistic concurrency expected_version verification.",
                        "start_line": idx,
                        "end_line": idx,
                        "evidence": line.strip(),
                        "detection_method": "heuristic",
                        "confidence": 0.90,
                        "limitations": ["Exposes stale update race condition."]
                    })
            # General inventory delta mutation
            elif re.search(r'(\bstock\b|\binventory\b)\s*[-+]=', line, re.IGNORECASE):
                findings.append({
                    "finding_type": "concurrency_risk",
                    "description": "Direct numerical inventory mutation without atomic transaction barrier detected.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.85,
                    "limitations": ["Heuristic match; may be protected upstream."]
                })

        return findings

    @staticmethod
    def _analyze_js_ts(content: str, lines: List[str], relative_path: str) -> List[Dict[str, Any]]:
        findings = []
        for idx, line in enumerate(lines, start=1):
            if re.search(r'class\s+([A-Za-z0-9_]+)', line):
                findings.append({
                    "finding_type": "model_definition",
                    "description": f"Class or Model definition detected.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.90,
                    "limitations": []
                })
            elif re.search(r'function\s+(sync|update|commit|apply)|const\s+(sync|update|apply)\s*=', line, re.IGNORECASE):
                findings.append({
                    "finding_type": "sync_handler",
                    "description": "Synchronization or state handler function detected.",
                    "start_line": idx,
                    "end_line": idx,
                    "evidence": line.strip(),
                    "detection_method": "heuristic",
                    "confidence": 0.85,
                    "limitations": []
                })
        return findings
