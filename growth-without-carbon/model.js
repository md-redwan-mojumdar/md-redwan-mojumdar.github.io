// The classification from src/analysis.py, so the page can redo it for any window.
// tests/test_parity.py checks that both give the same answers.
const Model = {
  FIRST: 1990,
  // Average yearly growth in log points: OLS slope of ln(value) on year.
  trend(values) {
    const n = values.length, mid = (n - 1) / 2;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      if (!(values[i] > 0)) return null;
      num += (i - mid) * Math.log(values[i]);
      den += (i - mid) ** 2;
    }
    return num / den;
  },
  status(g, e) {
    if (g === null || e === null) return 'nodata';
    if (g <= 0) return 'shrinking';
    if (e < 0) return 'absolute';
    return e < g ? 'relative' : 'coupled';
  },
  classify(panel, start, end) {
    const a = start - Model.FIRST, b = end - Model.FIRST + 1;
    return panel.map(c => {
      const g = Model.trend(c.gdp.slice(a, b)), e = Model.trend(c.co2.slice(a, b)), f = Model.trend(c.cons.slice(a, b));
      return {iso: c.iso, name: c.name, group: c.group, gdp: g, co2: e, cons: f, size: c.co2[b - 1],
        status: Model.status(g, e), statusCons: Model.status(g, f)};
    });
  },
  // Logarithmic mean Divisia split of the change in CO2; the four parts add up exactly.
  lmdi(c, start, end) {
    const a = start - Model.FIRST, b = end - Model.FIRST;
    if (!c.energy[a] || !c.energy[b]) return null;
    const x = c.co2[a], y = c.co2[b], L = Math.abs(y - x) < 1e-12 * x ? x : (y - x) / Math.log(y / x);
    const part = f => L * Math.log(f(b) / f(a));
    return {
      population: part(i => c.pop[i]), affluence: part(i => c.gdp[i] / c.pop[i]),
      energy_intensity: part(i => c.energy[i] / c.gdp[i]), carbon_intensity: part(i => c.co2[i] / c.energy[i]),
    };
  },
};
if (typeof module !== 'undefined') module.exports = Model;
