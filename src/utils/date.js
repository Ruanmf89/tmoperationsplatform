function isoNow() {
  return new Date().toISOString();
}

function isoDaysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

function toDateOnly(value) {
  return new Date(value).toISOString().slice(0, 10);
}

module.exports = { isoNow, isoDaysAgo, toDateOnly };
