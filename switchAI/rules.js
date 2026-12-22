/* AI Switch Check: the rules. 2 = fits, 1 = fits if, 0 = ruled out. An unknown counts as a no.
   test/check.sh compares every answer combination with test/rules_reference.py. */
(function (root) {
const SETUPS = ["stay_fix","biz_plan","eu_app","private_app","eu_host","local"];
const LEVELS = ["apps","configure","keys","terminal"];
function status(a) {
  const r = {}, why = {}; SETUPS.forEach(s => { r[s] = 2; why[s] = []; });
  const cap = (s, v, w) => { r[s] = Math.min(r[s], v); why[s].push([v, w]); };
  if (a.why === "conduct") { cap("stay_fix",0,"company"); cap("biz_plan",1,"othercompany"); }
  if (a.why === "country" || a.stop === "us_law") {
    cap("stay_fix",0,"uslaw"); cap("biz_plan",0,"uslaw");
    cap("eu_app", a.stop === "us_law" ? 0 : 1, "ussuppliers"); cap("private_app",1,"checksuppliers");
  }
  if (a.stop === "china_model") ["private_app","eu_host","local"].forEach(s => cap(s,1,"choosemodel"));
  const health = a.data === "health", sens = health || a.data === "others";
  if (sens) {
    cap("stay_fix", a.acct === "business" ? 2 : 0, "needbiz"); cap("eu_app", health ? 0 : 1, "bizterms");
    cap("private_app", health ? 0 : 1, "contract"); cap("eu_host",1,"contract");
    if (health) cap("biz_plan",1,"healthcontract");
  }
  if (a.budget === "free") {
    cap("biz_plan",0,"cost"); cap("eu_host",0,"payuse");
    if (sens) { cap("eu_app",0,"freecontract"); cap("private_app",0,"freecontract"); }
  }
  if (a.budget === "sub") cap("biz_plan",1,"bizprice");
  const paid = a.budget !== "free" || a.acct === "business", L = LEVELS.indexOf(a.level);
  if (L === 0) { cap("eu_host",0,"needkey"); cap("local",0,"needinstall"); }
  if (L === 1) cap("eu_host",1,"firstkey");
  cap("local",1,"computer");
  if (a.use === "longdocs") cap("local",1,"slowdocs");
  if (a.use === "workflow") {
    if (!paid) { cap("stay_fix",1,"freeflows"); cap("eu_app",1,"freeflows"); }
    cap("private_app", L === 0 ? 0 : 1, "fewerlinks");
    cap("eu_host", L < 2 ? 0 : 1, "buildlinks"); cap("local", L < 2 ? 0 : 1, "buildlinks");
  }
  if (a.use === "coding") {
    if (!paid) { cap("stay_fix",1,"freecode"); cap("eu_app",1,"freecode"); }
    cap("private_app",1,"codeplan");
    if (L < 2) { cap("eu_host",0,"codekey"); cap("local",0,"codekey"); } else cap("local",1,"weakcode");
  }
  if (a.first === "move") SETUPS.slice(0,4).forEach(s => cap(s,1,"single"));
  return { r, why };
}
const PREF = {
  privacy: ["local","private_app","eu_host","biz_plan","eu_app","stay_fix"],
  move: ["local","eu_host","private_app","eu_app","biz_plan","stay_fix"],
  ethics: ["private_app","eu_host","local","eu_app","biz_plan","stay_fix"],
  ease: ["stay_fix","eu_app","private_app","biz_plan","eu_host","local"] };
function order(a) { const o = PREF[a.first]; return a.why === "checking" ? ["stay_fix"].concat(o.filter(x => x !== "stay_fix")) : o; }
function best(a) { const { r } = status(a), b = Math.max(...Object.values(r)); return b ? order(a).find(s => r[s] === b) : "NOTHING"; }
/* When nothing fits: which single changed answer would open something? */
function openers(a) {
  const out = [], tryIt = (k, v) => { if (a[k] !== v && best(Object.assign({}, a, { [k]: v })) !== "NOTHING") out.push(k + ":" + v); };
  tryIt("data","ordinary"); const sens = a.data === "others" || a.data === "health";
  /* a data agreement comes with business plans, so never point someone with sensitive data at a personal one */
  if (a.budget === "free") { if (!sens) tryIt("budget","sub"); if (!out.includes("budget:sub")) tryIt("budget","business"); }
  else if (a.budget === "sub") tryIt("budget","business");
  const L = LEVELS.indexOf(a.level); for (let i = L + 1; i < 4; i++) { const n = out.length; tryIt("level", LEVELS[i]); if (out.length > n) break; }
  if (a.stop !== "none") tryIt("stop","none"); return out;
}
function gaps(a) {
  const g = [], sens = a.data === "others" || a.data === "health";
  if (a.first === "privacy" && a.acct !== "business" && a.train !== "off") g.push("train");
  if (sens && a.acct !== "business") g.push("others");
  if (sens && a.budget === "free" && a.acct !== "business") g.push("freeothers");
  if (a.first === "move" && a.saved === "no") g.push("nosave");
  if (a.why === "country" && a.stop !== "us_law") g.push("country");
  if ((a.use === "workflow" || a.use === "coding") && a.level === "apps") g.push("skill");
  return g;
}
const api = { SETUPS, LEVELS, status, order, best, openers, gaps };
if (typeof module !== "undefined") module.exports = api; else root.Rules = api;
})(this);
