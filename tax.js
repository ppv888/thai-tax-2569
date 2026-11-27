// Thai personal income tax (salary income 40(1)/40(2)) calculator.
// Sources: rd.go.th/59670.html (brackets), rd.go.th/556.html (expense 50% max 100,000),
// rd.go.th/fileadmin/download/tax_deductions_update280168.pdf (allowances).
(function (root) {
  const BRACKETS = [
    [150000, 0], [300000, 0.05], [500000, 0.10], [750000, 0.15],
    [1000000, 0.20], [2000000, 0.25], [5000000, 0.30], [Infinity, 0.35],
  ];

  const n = (v) => Math.max(0, Number(v) || 0);
  const cap = (v, max) => Math.min(n(v), max);

  function bracketTax(net) {
    let tax = 0, prev = 0, rate = 0;
    const rows = [];
    for (const [top, r] of BRACKETS) {
      if (net <= prev) break;
      const part = Math.min(net, top) - prev;
      const t = part * r;
      rows.push({ from: prev, to: Math.min(net, top), rate: r, tax: t });
      tax += t; rate = r; prev = top;
    }
    return { tax, rows, marginal: rate };
  }

  function calc(i) {
    const income = n(i.income);
    const expense = Math.min(income * 0.5, 100000);

    const life = cap(i.life, 100000);
    const health = cap(i.health, 25000);
    const lifeHealth = Math.min(life + health, 100000);

    const d = {
      personal: 60000,
      spouse: i.spouse ? 60000 : 0,
      child: n(i.child1) * 30000 + n(i.child2) * 60000,
      parents: Math.min(n(i.parents), 4) * 30000,
      disabled: n(i.disabled) * 60000,
      maternity: cap(i.maternity, 60000),
      sso: cap(i.sso, 10500),
      lifeHealth,
      parentHealth: cap(i.parentHealth, 15000),
      home: cap(i.home, 100000),
      retire: cap(i.retire, 500000),
      esg: Math.min(n(i.esg), income * 0.3, 300000),
      other: n(i.other),
    };
    const deductions = Object.values(d).reduce((a, b) => a + b, 0);

    const beforeDonation = Math.max(0, income - expense - deductions);
    const donationCap = beforeDonation * 0.1;
    const eDon = Math.min(n(i.eDonation) * 2, donationCap);
    const genDon = Math.min(n(i.donation), donationCap - eDon);
    const donation = eDon + genDon;

    const net = Math.max(0, beforeDonation - donation);
    const { tax, rows, marginal } = bracketTax(net);
    const withheld = n(i.withheld);
    return {
      income, expense, d, deductions, donation, net, tax, rows, marginal,
      withheld, balance: tax - withheld,
      effective: income ? tax / income : 0,
    };
  }

  root.ThaiTax = { calc, bracketTax };
  if (typeof module !== 'undefined') module.exports = root.ThaiTax;
})(typeof window !== 'undefined' ? window : globalThis);
