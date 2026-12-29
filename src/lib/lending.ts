import type { Loan, LoanPayment } from '../hooks/data';

export interface LoanState {
  principal: number;
  repaid: number;        // sum of repayments
  settlement: number | null; // amount received when the loan was settled, or null
  writtenOff: number;    // amount forgiven on settlement
  left: number;          // still owed (0 once settled)
  settled: boolean;
}

export function loanState(loan: Loan, payments: LoanPayment[]): LoanState {
  const principal = Number(loan.principal);
  const mine = payments.filter((p) => p.loan_id === loan.id);
  const repaid = mine.filter((p) => p.kind !== 'settlement').reduce((s, p) => s + Number(p.amount), 0);
  const settlementRow = mine.find((p) => p.kind === 'settlement');
  if (settlementRow) {
    const received = Number(settlementRow.amount);
    const writtenOff = Math.max(0, principal - repaid - received);
    return { principal, repaid, settlement: received, writtenOff, left: 0, settled: true };
  }
  return { principal, repaid, settlement: null, writtenOff: 0, left: Math.max(0, principal - repaid), settled: false };
}
