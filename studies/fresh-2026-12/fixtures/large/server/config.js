// rev 5a9caa23
export const config = {
  port: Number(process.env.PORT) || 8080,
  loanDays: 14,
  maxRenewals: 1,
  finePerDayCents: 25,
  fineCapCents: 1000,
  reminderDaysBefore: 2,
  requestsPerMinute: 60,
  pageSizeDefault: 20,
  pageSizeMax: 50,
};
// rev 2eaee170
