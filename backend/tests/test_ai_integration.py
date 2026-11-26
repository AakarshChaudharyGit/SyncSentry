import pytest
from pydantic import ValidationError
from app.ai.provider import HeuristicFallbackProvider, RuleSuggestion, RuleEvidence
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_heuristic_fallback_provider_returns_valid_suggestions():
    provider = HeuristicFallbackProvider()
    res = provider.suggest_rules({
        "files": ["inventory.py"],
        "findings": ["Function process_sale mutates stock"]
    })
    assert len(res.suggestions) >= 2
    for s in res.suggestions:
        assert isinstance(s, RuleSuggestion)
        assert s.requires_approval is True
        assert 0.0 <= s.confidence <= 1.0
        assert s.rule_type in ["numeric_minimum", "exactly_once"]
        assert len(s.evidence) > 0

def test_pydantic_validation_rejects_unsupported_rule_types():
    with pytest.raises(ValidationError):
        RuleSuggestion(
            name="Invalid Rule",
            description="Bad rule type",
            rule_type="arbitrary_unsupported_type",
            confidence=0.8,
            reasoning="Testing invalid type"
        )

def test_pydantic_validation_rejects_out_of_bounds_confidence():
    with pytest.raises(ValidationError):
        RuleSuggestion(
            name="Invalid Confidence",
            description="Confidence > 1.0",
            rule_type="numeric_minimum",
            confidence=1.5,
            reasoning="Testing out of bounds confidence"
        )

def test_ai_suggest_rules_endpoint():
    # 1. Create project
    proj = client.post("/api/projects", json={"name": "AI Test Project"}).json()
    pid = proj["id"]

    # 2. Call AI suggestion endpoint
    res = client.post(f"/api/projects/{pid}/ai-suggest-rules")
    assert res.status_code == 200
    data = res.json()
    assert "suggestions" in data
    assert len(data["suggestions"]) >= 2
    assert "summary" in data

    # 3. Clean up
    client.delete(f"/api/projects/{pid}")
