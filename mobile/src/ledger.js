export const money = amount => `Rs ${new Intl.NumberFormat('en-PK').format(amount || 0)}`;
export const month = value => new Date(`${value}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
export const entry = (committee, id) => committee.entries.find(item => item.id === id);
export const currentRound = committee => committee.rounds.find(round => !round.paidAt) || committee.rounds.at(-1);
export const memberPaid = (round, memberId) => {
  const adjustment = (round.shareAdjustments || []).find(item => item.memberId === memberId);
  return adjustment ? Boolean(adjustment.collectedAt) : Boolean(round.payments[memberId]?.paid);
};
export const collected = (committee, round) => committee.members.reduce((total, member) => total + (memberPaid(round, member.id) ? member.entries * committee.amount : 0), 0);
export const adjustmentTotals = committee => committee.rounds.reduce((totals, round) => (round.shareAdjustments || []).reduce((next, adjustment) => ({
  contributionsDue: next.contributionsDue + (adjustment.collectedAt ? 0 : adjustment.amount),
  payoutsDue: next.payoutsDue + (adjustment.paidAt ? 0 : adjustment.amount)
}), totals), { contributionsDue: 0, payoutsDue: 0 });
