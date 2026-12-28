// Deterministic sample-size planning for EXP-HUM-001 (science/experiments.json).
//
// Two-arm comparison of a continuous delayed outcome (blind independent
// assessment >= 7 days after the final session). Normal-approximation sizing
// for a two-sample t-test, inflated for attrition; the planned total is 240.
//
// This is planning infrastructure only. EXP-HUM-001 is planned, not run:
// no results exist and no efficacy claim is permitted from this script.
const Z_ALPHA_005 = 1.959964; // two-sided alpha = 0.05
const Z_POWER_80 = 0.841621;
const Z_POWER_90 = 1.281552;
const PLANNED_TOTAL = 240;

const perArm = (d, zPower) => Math.ceil(2 * ((Z_ALPHA_005 + zPower) / d) ** 2);
const inflate = (n, attrition) => Math.ceil(n / (1 - attrition));

console.log('EXP-HUM-001 planning: two-arm, continuous primary outcome, alpha=0.05 two-sided');
console.log(`Planned total N=${PLANNED_TOTAL} (${PLANNED_TOTAL / 2}/arm before attrition)\n`);
console.log('Smallest detectable standardized effect (d) at planned N, by power and attrition:');
for (const attrition of [0, 0.1, 0.2, 0.3]) {
  const effectivePerArm = (PLANNED_TOTAL / 2) * (1 - attrition);
  const d80 = (Z_ALPHA_005 + Z_POWER_80) * Math.sqrt(2 / effectivePerArm);
  const d90 = (Z_ALPHA_005 + Z_POWER_90) * Math.sqrt(2 / effectivePerArm);
  console.log(`  attrition ${(attrition * 100).toFixed(0)}%: d=${d80.toFixed(3)} (80% power), d=${d90.toFixed(3)} (90% power)`);
}
console.log('\nRequired per-arm N (before attrition inflation):');
console.log('  d      80% power   90% power');
for (const d of [0.2, 0.3, 0.4, 0.5, 0.65, 0.8]) {
  console.log(`  ${d.toFixed(2)}   ${String(perArm(d, Z_POWER_80)).padStart(9)}   ${String(perArm(d, Z_POWER_90)).padStart(9)}`);
}
console.log('\nWith 20% attrition inflation, total N required:');
for (const d of [0.3, 0.4, 0.5]) {
  console.log(`  d=${d.toFixed(2)}: 80% -> ${inflate(perArm(d, Z_POWER_80), 0.2) * 2}, 90% -> ${inflate(perArm(d, Z_POWER_90), 0.2) * 2}`);
}
console.log('\nNotes: normal approximation (adequate for planning at these sizes); clustering by');
console.log('teacher/classroom, stratification gains, and missing-data mechanisms must be');
console.log('modelled in the preregistration before recruitment. See docs/SCIENCE-EVALUATION.md.');
