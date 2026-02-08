/*
계산 로직(단순 근사):
1) 입력된 세전연봉(만원)을 원 단위로 변환(×10,000)
2) 세전 월급여 = 연봉 / 12
3) 공제율(근사): 국민연금 4.5%, 건강보험 3.545%, 고용보험 0.9%, 소득세+지방소득세 2.75%
   세후 월 실수령 = 세전 월급여 × (1 - 공제율 합계)
4) DC 퇴직금 월 적립 = 연봉 × (1/12) × (1/12) = 연봉 / 144
5) 퇴직금 포함 체감 월수령 = 세후 월 실수령 + DC 월 적립
*/

const deductionRates = {
  nationalPension: 0.045,
  healthInsurance: 0.03545,
  employmentInsurance: 0.009,
  incomeTaxApprox: 0.0275
};

const annualSalaryInput = document.getElementById("annualSalary");
const yearsInput = document.getElementById("years");
const calculateBtn = document.getElementById("calculateBtn");
const downloadCsvBtn = document.getElementById("downloadCsvBtn");
const scenarioButtons = document.querySelectorAll(".scenario-buttons button");

const grossMonthlyEl = document.getElementById("grossMonthly");
const netMonthlyEl = document.getElementById("netMonthly");
const dcMonthlyEl = document.getElementById("dcMonthly");
const effectiveMonthlyEl = document.getElementById("effectiveMonthly");

let baseAnnualSalary = 0;
let latestResult = null;

const formatWon = (amount) => `${Math.round(amount).toLocaleString("ko-KR")}원`;

const calculate = () => {
  const years = Number(yearsInput.value);
  const annualSalaryManwon = Number(annualSalaryInput.value);

  if (!Number.isFinite(years) || years < 0 || !Number.isFinite(annualSalaryManwon) || annualSalaryManwon <= 0) {
    alert("연차와 세전연봉을 올바르게 입력해 주세요.");
    return;
  }

  const annualSalaryWon = annualSalaryManwon * 10000;
  const grossMonthly = annualSalaryWon / 12;
  const totalDeductionRate = Object.values(deductionRates).reduce((a, b) => a + b, 0);
  const netMonthly = grossMonthly * (1 - totalDeductionRate);
  const dcMonthly = annualSalaryWon / 144;
  const effectiveMonthly = netMonthly + dcMonthly;

  latestResult = {
    years,
    annualSalaryManwon,
    grossMonthly,
    netMonthly,
    dcMonthly,
    effectiveMonthly,
    totalDeductionRate
  };

  grossMonthlyEl.textContent = formatWon(grossMonthly);
  netMonthlyEl.textContent = formatWon(netMonthly);
  dcMonthlyEl.textContent = formatWon(dcMonthly);
  effectiveMonthlyEl.textContent = formatWon(effectiveMonthly);
};

annualSalaryInput.addEventListener("input", () => {
  const current = Number(annualSalaryInput.value);
  baseAnnualSalary = Number.isFinite(current) && current > 0 ? current : 0;
});

scenarioButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const weight = Number(button.dataset.weight);
    const currentAnnual = Number(annualSalaryInput.value);

    if (baseAnnualSalary <= 0) {
      baseAnnualSalary = Number.isFinite(currentAnnual) && currentAnnual > 0 ? currentAnnual : 0;
    }

    if (baseAnnualSalary <= 0) {
      alert("먼저 세전연봉을 입력해 주세요.");
      return;
    }

    annualSalaryInput.value = Math.round(baseAnnualSalary * weight);
    calculate();
  });
});

calculateBtn.addEventListener("click", calculate);

downloadCsvBtn.addEventListener("click", () => {
  if (!latestResult) {
    alert("먼저 계산을 실행해 주세요.");
    return;
  }

  const rows = [
    ["항목", "값"],
    ["연차(년)", latestResult.years],
    ["세전연봉(만원)", latestResult.annualSalaryManwon],
    ["세전 월급여(원)", Math.round(latestResult.grossMonthly)],
    ["세후 월 실수령(원)", Math.round(latestResult.netMonthly)],
    ["DC 퇴직금 월 적립(원)", Math.round(latestResult.dcMonthly)],
    ["퇴직금 포함 체감 월수령(원)", Math.round(latestResult.effectiveMonthly)],
    ["총 공제율(근사)", `${(latestResult.totalDeductionRate * 100).toFixed(3)}%`]
  ];

  const csv = rows.map((row) => row.join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "salary_calculation.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});
