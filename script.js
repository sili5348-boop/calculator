(function () {
  // Google Apps Script 웹 앱 주소를 여기에 넣으면 계산 기록이 시트에 저장됩니다.
  var SHEET_URL = "https://script.google.com/macros/s/AKfycbzgrS72OOsm42b_i3uSEigWEvMLKiszwEnANIEZp1De8Waus819BRPWXM0_Msxs7Uc4_A/exec";
  var screen = document.getElementById("screen");
  var history = document.getElementById("history");

  var current = "0";      // 지금 입력 중인 숫자 (문자열)
  var previous = null;    // 앞에서 입력한 숫자
  var operator = null;    // 선택한 연산자
  var justEvaluated = false;
  var hasError = false;

  function show() {
    screen.textContent = current.replace("-", "−");
    history.textContent = previous !== null && operator ? previous + " " + operator : "";
  }

  function calculate(a, op, b) {
    a = parseFloat(a);
    b = parseFloat(b);
    var r;
    if (op === "+") r = a + b;
    else if (op === "−") r = a - b;
    else if (op === "×") r = a * b;
    else if (op === "÷") {
      if (b === 0) return null;
      r = a / b;
    }
    // 0.1 + 0.2 같은 소수 오차 정리
    return String(parseFloat(r.toPrecision(12)));
  }

  function setError() {
    current = "오류";
    previous = null;
    operator = null;
    hasError = true;
    show();
  }

  function clearAll() {
    current = "0";
    previous = null;
    operator = null;
    justEvaluated = false;
    hasError = false;
    show();
  }

  function inputDigit(d) {
    if (hasError) clearAll();
    if (justEvaluated) { current = "0"; justEvaluated = false; }
    if (current.replace(/[-.]/g, "").length >= 12) return;
    current = current === "0" ? d : current + d;
    show();
  }

  function inputDecimal() {
    if (hasError) clearAll();
    if (justEvaluated) { current = "0"; justEvaluated = false; }
    if (current.indexOf(".") === -1) current += ".";
    show();
  }

  function backspace() {
    if (hasError) return clearAll();
    if (justEvaluated) return;
    current = current.length > 1 && current !== "-0" ? current.slice(0, -1) : "0";
    if (current === "-") current = "0";
    show();
  }

  function chooseOperator(op) {
    if (hasError) return;
    if (operator && !justEvaluated && previous !== null) {
      var r = calculate(previous, operator, current);
      if (r === null) return setError();
      current = r;
    }
    previous = current;
    operator = op;
    justEvaluated = true; // 다음 숫자 입력 시 새로 시작
    show();
  }

  function equals() {
    if (hasError || !operator || previous === null) return;
    var r = calculate(previous, operator, current);
    if (r === null) return setError();
    history.textContent = previous + " " + operator + " " + current + " =";
    saveRecord(previous + " " + operator + " " + current, r);
    current = r;
    previous = null;
    operator = null;
    justEvaluated = true;
    screen.textContent = current.replace("-", "−");
  }

  document.querySelector(".keys").addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var action = btn.dataset.action;
    if (action === "digit") inputDigit(btn.dataset.value);
    else if (action === "decimal") inputDecimal();
    else if (action === "operator") chooseOperator(btn.dataset.value);
    else if (action === "equals") equals();
    else if (action === "backspace") backspace();
    else if (action === "clear") clearAll();
  });

  // 키보드 입력 지원
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k >= "0" && k <= "9") inputDigit(k);
    else if (k === ".") inputDecimal();
    else if (k === "+") chooseOperator("+");
    else if (k === "-") chooseOperator("−");
    else if (k === "*") chooseOperator("×");
    else if (k === "/") { e.preventDefault(); chooseOperator("÷"); }
    else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); }
    else if (k === "Backspace") backspace();
    else if (k === "Escape" || k === "c" || k === "C") clearAll();
  });

  // 계산 기록 (이 브라우저에 최근 20개 + 시트로 전송)
  var logList = document.getElementById("log-list");
  var records = [];
  try { records = JSON.parse(localStorage.getItem("calc-history") || "[]"); } catch (e) {}
  if (!Array.isArray(records)) records = [];

  function renderLog() {
    logList.innerHTML = "";
    if (!records.length) {
      var empty = document.createElement("li");
      empty.className = "log-empty";
      empty.textContent = "아직 기록이 없어요";
      logList.appendChild(empty);
      return;
    }
    records.forEach(function (r) {
      var li = document.createElement("li");
      var a = document.createElement("span");
      a.textContent = r.expr + " =";
      var b = document.createElement("span");
      b.className = "res";
      b.textContent = r.result.replace("-", "−");
      li.appendChild(a);
      li.appendChild(b);
      li.addEventListener("click", function () {   // 누르면 결과를 다시 불러오기
        clearAll();
        current = r.result;
        justEvaluated = true;
        show();
      });
      logList.appendChild(li);
    });
  }

  function saveRecord(expr, result) {
    records.unshift({ expr: expr, result: result });
    records = records.slice(0, 20);
    try { localStorage.setItem("calc-history", JSON.stringify(records)); } catch (e) {}
    renderLog();
    if (SHEET_URL) {
      try {
        fetch(SHEET_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ expr: expr, result: result })
        }).catch(function () {});
      } catch (e) {}
    }
  }

  document.getElementById("log-clear").addEventListener("click", function () {
    records = [];
    try { localStorage.setItem("calc-history", "[]"); } catch (e) {}
    renderLog();
  });
  if (SHEET_URL) document.getElementById("log-note").hidden = false;
  renderLog();

  // 색상 선택 (선택한 색은 브라우저에 저장)
  var swatches = document.querySelectorAll(".swatch");
  function applyTheme(name) {
    document.documentElement.dataset.theme = name;
    swatches.forEach(function (b) {
      b.classList.toggle("selected", b.dataset.theme === name);
    });
  }
  var saved = "blue";
  try { saved = localStorage.getItem("calc-theme") || "blue"; } catch (e) {}
  applyTheme(saved);
  document.querySelector(".themes").addEventListener("click", function (e) {
    var b = e.target.closest(".swatch");
    if (!b) return;
    applyTheme(b.dataset.theme);
    try { localStorage.setItem("calc-theme", b.dataset.theme); } catch (e) {}
  });

  // 어두운 모드 (저장된 값이 없으면 기기 설정을 따라감)
  var modeBtn = document.getElementById("mode-toggle");
  function applyMode(mode) {
    document.documentElement.dataset.mode = mode;
    modeBtn.textContent = mode === "dark" ? "☀️" : "🌙";
  }
  var mode = null;
  try { mode = localStorage.getItem("calc-mode"); } catch (e) {}
  if (!mode) {
    mode = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyMode(mode);
  modeBtn.addEventListener("click", function () {
    mode = document.documentElement.dataset.mode === "dark" ? "light" : "dark";
    applyMode(mode);
    try { localStorage.setItem("calc-mode", mode); } catch (e) {}
  });

  show();
})();
