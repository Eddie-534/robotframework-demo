from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


Mode = Literal["manual", "scenario", "device"]
DeviceType = Literal["serial", "can", "scpi", "bms-sdk"]
ScenarioName = Literal["normal", "over_temp", "low_voltage"]


class Metrics(BaseModel):
    ocv_v: float
    charge_current_a: float
    charge_end_voltage_v: float
    discharge_end_voltage_v: float
    temperature_c: float


class DeviceConfig(BaseModel):
    device_type: DeviceType
    endpoint: str
    baudrate: int | None = None
    note: str | None = None


class SuiteRequest(BaseModel):
    mode: Mode
    scenario: ScenarioName | None = None
    metrics: Metrics | None = None
    device_config: DeviceConfig | None = None
    suite_name: Literal["normal", "abnormal", "regression"] = "regression"


class KeywordResult(BaseModel):
    name: str
    status: Literal["PASS", "FAIL", "INFO"]
    detail: str


class SuiteResponse(BaseModel):
    suite_name: str
    mode: Mode
    scenario: str
    business_result: Literal["PASS", "FAIL"]
    expected_result: Literal["PASS", "FAIL"]
    report_title: str
    log_title: str
    summary_path: str
    report_overview: list[KeywordResult]
    metric_snapshot: Metrics
    source_description: str
    device_preview: DeviceConfig | None = None
