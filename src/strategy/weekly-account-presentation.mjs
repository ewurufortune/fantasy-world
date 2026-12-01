import {formatFunds} from './currency.mjs';
// Read the receipts saved with this week; never roll new reasons when reopening it.
export function weeklyAccountPresentation(report){
 const receipts=report.incomeSources||[];
 const detail=[
  `Cash: ${formatFunds(report.funds)} (${formatFunds(report.change,{signed:true})} this week).`,
  `Income from connections: ${formatFunds(report.income)}.`,
  ...receipts.map(r=>`${r.groupName} · ${formatFunds(r.amount,{signed:true})}\n${r.detail}`),
  ...(!receipts.length?[report.income?'Individual receipts were not recorded for this week.':'No income from connections this week.']:[]),
  `Music earnings: ${formatFunds(report.music?.payout||0)}.\n${(report.music?.streams||0).toLocaleString()} streams · ${(report.music?.sales||0).toLocaleString()} sales.`,
  ...(report.costs?.total?[`Running costs: ${formatFunds(report.costs.paid??report.costs.total)} (crew payroll ${formatFunds(report.costs.payroll)}, luxury upkeep ${formatFunds(report.costs.upkeep)}).`]:[])
 ].join('\n\n');
 return {details:detail,scrollDetails:true,line:`We ended the week with ${formatFunds(report.funds)}. ${report.pending?`${report.pending} assignment${report.pending===1?' is':'s are'} still running.`:'Our people have no unfinished assignments.'}`};
}
