const state = {
  mode: "scenario",
  bootstrap: null,
  result: null,
};

const modeSwitch = document.getElementById("modeSwitch");
const modeLabel = document.getElementById("modeLabel");
const suiteLabel = document.getElementById("suiteLabel");
const suiteName = document.getElementById("suiteName");
const scenarioSelect = document.getElementById("scenarioSelect");
const scenarioPreview = document.getElementById("scenarioPreview");
const manualBox = document.getElementById("manualBox");
const scenarioBox = document.getElementById("scenarioBox");
const deviceBox = document.getElementById("deviceBox");
const deviceType = document.getElementById("deviceType");
const runButton = document.getElementById("runButton");
const exportButton = document.getElementById("exportButton");
const exportHtmlButton = document.getElementById("exportHtmlButton");
const summaryBox = document.getElementById("summaryBox");
const keywordList = document.getElementById("keywordList");

async function init() {
  const response = await fetch("/api/bootstrap");
  state.bootstrap = await response.json();

  state.bootstrap.suiteNames.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    suiteName.append(option);
  });

  Object.keys(state.bootstrap.scenarios).forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    scenarioSelect.append(option);
  });

  state.bootstrap.deviceTypes.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    deviceType.append(option);
  });

  renderScenarioPreview();
}

function renderScenarioPreview() {
  const scenario = state.bootstrap.scenarios[scenarioSelect.value];
  if (!scenario) return;
  scenarioPreview.innerHTML = `
    <strong>${scenarioSelect.value}</strong>
    <p>OCV ${scenario.ocv_v} / 充电电流 ${scenario.charge_current_a} / 充电截止 ${scenario.charge_end_voltage_v} / 放电截止 ${scenario.discharge_end_voltage_v} / 温度 ${scenario.temperature_c}</p>
  `;
}

function setMode(mode) {
  state.mode = mode;
  [...modeSwitch.querySelectorAll("button")].forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  scenarioBox.classList.toggle("hidden", mode !== "scenario");
  manualBox.classList.toggle("hidden", mode === "scenario");
  deviceBox.classList.toggle("hidden", mode !== "device");
  modeLabel.textContent = mode === "scenario" ? "模拟场景" : mode === "manual" ? "手动输入" : "真实设备";
}

function currentMetrics() {
  return {
    ocv_v: Number(document.querySelector('input[name="ocv_v"]').value),
    charge_current_a: Number(document.querySelector('input[name="charge_current_a"]').value),
    charge_end_voltage_v: Number(document.querySelector('input[name="charge_end_voltage_v"]').value),
    discharge_end_voltage_v: Number(document.querySelector('input[name="discharge_end_voltage_v"]').value),
    temperature_c: Number(document.querySelector('input[name="temperature_c"]').value),
  };
}

async function runSuite() {
  const payload = {
    mode: state.mode,
    suite_name: suiteName.value,
  };

  if (state.mode === "scenario") {
    payload.scenario = scenarioSelect.value;
  } else if (state.mode === "manual") {
    payload.metrics = currentMetrics();
  } else {
    payload.metrics = currentMetrics();
    payload.device_config = {
      device_type: deviceType.value,
      endpoint: document.getElementById("deviceEndpoint").value,
      baudrate: Number(document.getElementById("deviceBaudrate").value) || null,
      note: document.getElementById("deviceNote").value || null,
    };
  }

  runButton.disabled = true;
  runButton.textContent = "执行中...";

  const response = await fetch("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const result = await response.json();
  state.result = result;
  renderResult(result);
  exportButton.disabled = false;
  exportHtmlButton.disabled = false;

  runButton.disabled = false;
  runButton.textContent = "执行套件";
}

function renderResult(result) {
  suiteLabel.textContent = result.suite_name;
  const badgeClass = result.business_result === "PASS" ? "pass" : "fail";
  summaryBox.innerHTML = `
    <div class="badge ${badgeClass}">${result.business_result}</div>
    <h3>${result.business_result === "PASS" ? "回归通过" : "回归失败"}</h3>
    <p>预期结果：${result.expected_result}，业务结果：${result.business_result}</p>
    <p>${result.source_description}</p>
    <p>结果摘要文件：${result.summary_path}</p>
  `;

  keywordList.innerHTML = result.report_overview
    .map(
      (item) => `
        <article class="keyword-card">
          <div>
            <h4>${item.name}</h4>
            <p>${item.detail}</p>
          </div>
          <div class="keyword-status ${item.status.toLowerCase()}">${item.status}</div>
        </article>
      `
    )
    .join("");
}

function exportJson() {
  if (!state.result) return;
  const blob = new Blob([JSON.stringify(state.result, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `robotframework-web-${Date.now()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportHtml() {
  if (!state.result) return;
  const result = state.result;
  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>Robot Framework Battery Report</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 32px; color: #1f140c; background: #fcf8f3; }
      .header, .card { background: #fff; border: 1px solid #eadfd0; border-radius: 18px; padding: 22px; }
      .header { margin-bottom: 18px; }
      .badge { display:inline-block; padding:8px 14px; border-radius:999px; font-size:12px; font-weight:bold; }
      .pass { background:#dcfce7; color:#047857; }
      .fail { background:#fee2e2; color:#b91c1c; }
      .info { background:#e0ecff; color:#1d4ed8; }
      h1, h2, h3 { margin:0; }
      .meta { margin-top: 14px; color: #6f6255; line-height: 1.7; }
      .card { margin-top: 14px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { padding: 10px 8px; border-bottom: 1px solid #f2e9de; text-align: left; font-size: 14px; }
      th { color: #6f6255; }
    </style>
  </head>
  <body>
    <section class="header">
      <span class="badge ${result.business_result === "PASS" ? "pass" : "fail"}">${result.business_result}</span>
      <h1 style="margin-top:12px;">Robot Framework 电池回归报告</h1>
      <div class="meta">
        <div>套件：${result.suite_name}</div>
        <div>模式：${result.mode}</div>
        <div>场景：${result.scenario}</div>
        <div>预期结果：${result.expected_result}</div>
        <div>实际结果：${result.business_result}</div>
        <div>摘要路径：${result.summary_path}</div>
        <div>说明：${result.source_description}</div>
      </div>
    </section>
    <section class="card">
      <h2>关键字执行概览</h2>
      <table>
        <thead>
          <tr>
            <th>关键字</th>
            <th>状态</th>
            <th>细节</th>
          </tr>
        </thead>
        <tbody>
          ${result.report_overview
            .map(
              (item) => `
            <tr>
              <td>${item.name}</td>
              <td>${item.status}</td>
              <td>${item.detail}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    </section>
    <section class="card">
      <h2>指标快照</h2>
      <table>
        <thead>
          <tr>
            <th>指标</th>
            <th>值</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>开路电压</td><td>${result.metric_snapshot.ocv_v}</td></tr>
          <tr><td>充电电流</td><td>${result.metric_snapshot.charge_current_a}</td></tr>
          <tr><td>充电截止电压</td><td>${result.metric_snapshot.charge_end_voltage_v}</td></tr>
          <tr><td>放电截止电压</td><td>${result.metric_snapshot.discharge_end_voltage_v}</td></tr>
          <tr><td>温度</td><td>${result.metric_snapshot.temperature_c}</td></tr>
        </tbody>
      </table>
    </section>
  </body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `robotframework-web-${Date.now()}.html`;
  anchor.click();
  URL.revokeObjectURL(url);
}

modeSwitch.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-mode]");
  if (!button) return;
  setMode(button.dataset.mode);
});
suiteName.addEventListener("change", () => {
  suiteLabel.textContent = suiteName.value;
});
scenarioSelect.addEventListener("change", renderScenarioPreview);
runButton.addEventListener("click", runSuite);
exportButton.addEventListener("click", exportJson);
exportHtmlButton.addEventListener("click", exportHtml);

init();
