from __future__ import annotations

from .models import DeviceConfig, KeywordResult, Metrics, SuiteRequest, SuiteResponse


SCENARIOS = {
    "normal": Metrics(
        ocv_v=3.88,
        charge_current_a=1.10,
        charge_end_voltage_v=4.18,
        discharge_end_voltage_v=3.26,
        temperature_c=30.8,
    ),
    "over_temp": Metrics(
        ocv_v=3.91,
        charge_current_a=1.05,
        charge_end_voltage_v=4.17,
        discharge_end_voltage_v=3.24,
        temperature_c=48.9,
    ),
    "low_voltage": Metrics(
        ocv_v=3.42,
        charge_current_a=0.96,
        charge_end_voltage_v=3.93,
        discharge_end_voltage_v=2.82,
        temperature_c=29.4,
    ),
}


LIMITS = {
    "ocv_v": (3.6, 4.2),
    "charge_current_a": (0.8, 1.5),
    "charge_end_voltage_v": (4.0, 4.25),
    "discharge_end_voltage_v": (3.0, 3.8),
    "temperature_c": (15.0, 45.0),
}


def _in_range(key: str, value: float) -> bool:
    minimum, maximum = LIMITS[key]
    return minimum <= value <= maximum


def _keyword_status(metrics: Metrics) -> list[KeywordResult]:
    items = []
    checks = [
        ("Load Scenario", "INFO", "已加载场景数据或手动输入数据"),
        (
            "Voltage Should Be In Range",
            "PASS" if _in_range("ocv_v", metrics.ocv_v) else "FAIL",
            f"OCV = {metrics.ocv_v:.2f} V",
        ),
        (
            "Current Should Be In Range",
            "PASS" if _in_range("charge_current_a", metrics.charge_current_a) else "FAIL",
            f"Charge current = {metrics.charge_current_a:.2f} A",
        ),
        (
            "Charge End Voltage Should Be In Range",
            "PASS" if _in_range("charge_end_voltage_v", metrics.charge_end_voltage_v) else "FAIL",
            f"Charge end voltage = {metrics.charge_end_voltage_v:.2f} V",
        ),
        (
            "Discharge End Voltage Should Be In Range",
            "PASS" if _in_range("discharge_end_voltage_v", metrics.discharge_end_voltage_v) else "FAIL",
            f"Discharge end voltage = {metrics.discharge_end_voltage_v:.2f} V",
        ),
        (
            "Temperature Should Be In Range",
            "PASS" if _in_range("temperature_c", metrics.temperature_c) else "FAIL",
            f"Temperature = {metrics.temperature_c:.1f} C",
        ),
    ]
    for name, status, detail in checks:
        items.append(KeywordResult(name=name, status=status, detail=detail))
    return items


def _business_result(metrics: Metrics) -> str:
    return (
        "PASS"
        if all(_in_range(key, getattr(metrics, key)) for key in LIMITS)
        else "FAIL"
    )


def _expected_result(scenario: str, metrics: Metrics, mode: str) -> str:
    if mode == "manual":
        return _business_result(metrics)
    return "PASS" if scenario == "normal" else "FAIL"


def execute_suite(payload: SuiteRequest) -> SuiteResponse:
    if payload.mode == "manual":
        if payload.metrics is None:
            raise ValueError("手动模式必须提供 metrics")
        metrics = payload.metrics
        scenario = "manual_entry"
    elif payload.mode == "scenario":
        if payload.scenario is None:
            raise ValueError("场景模式必须提供 scenario")
        metrics = SCENARIOS[payload.scenario]
        scenario = payload.scenario
    else:
        if payload.device_config is None:
            raise ValueError("设备模式必须提供 device_config")
        metrics = payload.metrics or SCENARIOS["normal"]
        scenario = "device_preview"

    business_result = _business_result(metrics)
    expected_result = _expected_result(scenario, metrics, payload.mode)
    source_description = (
        "当前结果来自手动输入数值。"
        if payload.mode == "manual"
        else f"当前结果来自模拟场景 `{scenario}`。"
        if payload.mode == "scenario"
        else "当前结果来自设备接入预留模式，可用于后续串口/CAN/SCPI/BMS 适配。"
    )

    return SuiteResponse(
        suite_name=payload.suite_name,
        mode=payload.mode,
        scenario=scenario,
        business_result=business_result,  # type: ignore[arg-type]
        expected_result=expected_result,  # type: ignore[arg-type]
        report_title="Battery RF Web Report",
        log_title="Battery RF Web Log",
        summary_path=f"artifacts/{scenario}_summary.json",
        report_overview=_keyword_status(metrics),
        metric_snapshot=metrics,
        source_description=source_description,
        device_preview=payload.device_config,
    )
