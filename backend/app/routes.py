from __future__ import annotations

from fastapi import APIRouter, HTTPException

from .models import SuiteRequest
from .services import LIMITS, SCENARIOS, execute_suite


router = APIRouter(tags=["suite"])


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/bootstrap")
def bootstrap() -> dict[str, object]:
    return {
        "limits": LIMITS,
        "scenarios": {name: metrics.model_dump() for name, metrics in SCENARIOS.items()},
        "suiteNames": ["normal", "abnormal", "regression"],
        "deviceTypes": ["serial", "can", "scpi", "bms-sdk"],
    }


@router.post("/execute")
def execute(payload: SuiteRequest):
    try:
        return execute_suite(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
