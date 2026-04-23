const display = document.querySelector("#display");
const historyDisplay = document.querySelector("#history");
const keys = document.querySelector(".keys");
const quickActions = document.querySelector(".quick-actions");

const calculator = {
  firstValue: null,
  operator: null,
  waitingForSecondValue: false,
  displayValue: "0",
  expression: "",
};

const operatorLabels = {
  "+": "+",
  "-": "-",
  "*": "x",
  "/": "/",
};

function formatForDisplay(value) {
  if (!Number.isFinite(value)) {
    return "Erro";
  }

  const normalized = Object.is(value, -0) ? 0 : value;
  const formatted = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 10,
  }).format(normalized);

  return formatted.length > 16 ? normalized.toExponential(8).replace(".", ",") : formatted;
}

function parseDisplayValue() {
  return Number(calculator.displayValue.replace(",", "."));
}

function updateDisplay() {
  display.value = calculator.displayValue;
  display.textContent = calculator.displayValue;
  historyDisplay.textContent = calculator.expression || "Pronto";
}

function inputNumber(number) {
  if (calculator.waitingForSecondValue) {
    calculator.displayValue = number;
    calculator.waitingForSecondValue = false;
    updateDisplay();
    return;
  }

  if (calculator.displayValue === "0" || calculator.displayValue === "Erro") {
    calculator.displayValue = number;
  } else if (calculator.displayValue.replace("-", "").length < 15) {
    calculator.displayValue += number;
  }

  updateDisplay();
}

function inputDecimal() {
  if (calculator.waitingForSecondValue || calculator.displayValue === "Erro") {
    calculator.displayValue = "0,";
    calculator.waitingForSecondValue = false;
    updateDisplay();
    return;
  }

  if (!calculator.displayValue.includes(",")) {
    calculator.displayValue += ",";
  }

  updateDisplay();
}

function calculate(firstValue, secondValue, operator) {
  if (operator === "+") return firstValue + secondValue;
  if (operator === "-") return firstValue - secondValue;
  if (operator === "*") return firstValue * secondValue;
  if (operator === "/") return secondValue === 0 ? NaN : firstValue / secondValue;
  return secondValue;
}

function handleOperator(nextOperator) {
  const inputValue = parseDisplayValue();

  if (calculator.operator && calculator.waitingForSecondValue) {
    calculator.operator = nextOperator;
    calculator.expression = `${formatForDisplay(calculator.firstValue)} ${operatorLabels[nextOperator]}`;
    updateDisplay();
    return;
  }

  if (calculator.firstValue === null) {
    calculator.firstValue = inputValue;
  } else if (calculator.operator) {
    const result = calculate(calculator.firstValue, inputValue, calculator.operator);
    calculator.displayValue = formatForDisplay(result);
    calculator.firstValue = result;
  }

  calculator.waitingForSecondValue = true;
  calculator.operator = nextOperator;
  calculator.expression = `${calculator.displayValue} ${operatorLabels[nextOperator]}`;
  updateDisplay();
}

function performCalculation() {
  if (!calculator.operator || calculator.firstValue === null) return;

  const secondValue = parseDisplayValue();
  const result = calculate(calculator.firstValue, secondValue, calculator.operator);
  calculator.expression = `${formatForDisplay(calculator.firstValue)} ${operatorLabels[calculator.operator]} ${formatForDisplay(secondValue)} =`;
  calculator.displayValue = formatForDisplay(result);
  calculator.firstValue = null;
  calculator.operator = null;
  calculator.waitingForSecondValue = true;
  updateDisplay();
}

function clearCalculator() {
  calculator.firstValue = null;
  calculator.operator = null;
  calculator.waitingForSecondValue = false;
  calculator.displayValue = "0";
  calculator.expression = "";
  updateDisplay();
}

function clearEntry() {
  calculator.displayValue = "0";
  calculator.waitingForSecondValue = false;
  updateDisplay();
}

function backspace() {
  if (calculator.waitingForSecondValue || calculator.displayValue === "Erro") {
    calculator.displayValue = "0";
    calculator.waitingForSecondValue = false;
  } else {
    calculator.displayValue = calculator.displayValue.length > 1
      ? calculator.displayValue.slice(0, -1)
      : "0";
  }

  if (calculator.displayValue === "-") {
    calculator.displayValue = "0";
  }

  updateDisplay();
}

function toggleSign() {
  if (calculator.displayValue === "0" || calculator.displayValue === "Erro") return;
  calculator.displayValue = calculator.displayValue.startsWith("-")
    ? calculator.displayValue.slice(1)
    : `-${calculator.displayValue}`;
  updateDisplay();
}

function percent() {
  const value = parseDisplayValue() / 100;
  calculator.displayValue = formatForDisplay(value);
  updateDisplay();
}

async function copyResult(button) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(calculator.displayValue);
    } else {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(display);
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand("copy");
      selection.removeAllRanges();
    }

    const originalText = button.textContent;
    button.textContent = "copiado";
    setTimeout(() => {
      button.textContent = originalText;
    }, 900);
  } catch {
    historyDisplay.textContent = "Nao foi possivel copiar";
  }
}

function flashButton(selector) {
  const button = document.querySelector(selector);
  if (!button) return;
  button.classList.add("is-pressed");
  setTimeout(() => button.classList.remove("is-pressed"), 130);
}

function runAction(action, button) {
  if (action === "decimal") inputDecimal();
  if (action === "calculate") performCalculation();
  if (action === "clear") clearCalculator();
  if (action === "clear-entry") clearEntry();
  if (action === "backspace") backspace();
  if (action === "toggle-sign") toggleSign();
  if (action === "percent") percent();
  if (action === "copy") copyResult(button);
}

function handleButtonClick(event) {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.number) {
    inputNumber(button.dataset.number);
  } else if (button.dataset.operator) {
    handleOperator(button.dataset.operator);
  } else if (button.dataset.action) {
    runAction(button.dataset.action, button);
  }
}

function handleKeyboard(event) {
  const key = event.key;

  if (/^\d$/.test(key)) {
    event.preventDefault();
    inputNumber(key);
    flashButton(`[data-number="${key}"]`);
    return;
  }

  const keyboardOperators = {
    "+": "+",
    "-": "-",
    "*": "*",
    "/": "/",
  };

  if (keyboardOperators[key]) {
    event.preventDefault();
    const operator = keyboardOperators[key];
    handleOperator(operator);
    flashButton(`[data-operator="${operator}"]`);
    return;
  }

  const actions = {
    Enter: "calculate",
    "=": "calculate",
    Escape: "clear",
    Backspace: "backspace",
    "%": "percent",
    ",": "decimal",
    ".": "decimal",
  };

  if (actions[key]) {
    event.preventDefault();
    runAction(actions[key], document.querySelector(`[data-action="${actions[key]}"]`));
    flashButton(`[data-action="${actions[key]}"]`);
  }
}

keys.addEventListener("click", handleButtonClick);
quickActions.addEventListener("click", handleButtonClick);
document.addEventListener("keydown", handleKeyboard);

updateDisplay();
