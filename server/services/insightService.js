const portfolioService = require('./portfolioService');

const USD_TO_INR = 83;
const STCG_RATE = 0.20;
const LTCG_RATE = 0.125;
const LTCG_EXEMPTION = 125000;

const inr = (value) => Math.round(value * USD_TO_INR);

class InsightService {
  async getInsights(userId) {
    const [portfolios, transactions] = await Promise.all([
      portfolioService.getPortfolios(userId),
      portfolioService.getUserTransactions(userId),
    ]);

    const holdings = portfolios.flatMap((portfolio) => portfolio.holdings || []);
    const allocation = this.buildAllocation(holdings);
    return {
      generatedAt: new Date().toISOString(),
      health: this.healthScore(allocation, holdings),
      allocation,
      rebalancing: this.rebalancing(allocation),
      tax: this.estimateTax(transactions),
      stressTest: this.stressTest(portfolios),
    };
  }

  buildAllocation(holdings) {
    const bySector = {};
    const bySymbol = {};
    let totalValue = 0;

    holdings.forEach((holding) => {
      const value = Number(holding.currentValue || holding.quantity * holding.averageBuyPrice || 0);
      const sector = holding.sector || 'Other';
      totalValue += value;
      bySector[sector] = (bySector[sector] || 0) + value;
      bySymbol[holding.symbol] = (bySymbol[holding.symbol] || 0) + value;
    });

    const makeItems = (items) => Object.entries(items)
      .map(([name, value]) => ({ name, value, weight: totalValue ? Number((value / totalValue * 100).toFixed(1)) : 0 }))
      .sort((a, b) => b.value - a.value);

    return { totalValue, sectors: makeItems(bySector), symbols: makeItems(bySymbol) };
  }

  healthScore(allocation, holdings) {
    if (!holdings.length) {
      return { score: 0, label: 'Getting started', factors: ['Add holdings to calculate diversification and concentration.'] };
    }
    const largestStock = allocation.symbols[0]?.weight || 0;
    const largestSector = allocation.sectors[0]?.weight || 0;
    const sectorCount = allocation.sectors.length;
    let score = 100;
    if (largestStock > 20) score -= Math.min(35, Math.round(largestStock - 20));
    if (largestSector > 40) score -= Math.min(25, Math.round((largestSector - 40) * 0.8));
    if (sectorCount < 3) score -= 15;
    if (holdings.length < 5) score -= 10;
    score = Math.max(0, Math.round(score));
    const factors = [];
    if (largestStock > 20) factors.push(`${allocation.symbols[0].name} is ${largestStock}% of your portfolio.`);
    if (largestSector > 40) factors.push(`${allocation.sectors[0].name} is ${largestSector}% of your portfolio.`);
    if (sectorCount < 3) factors.push('Your investments span fewer than three sectors.');
    if (!factors.length) factors.push('Your portfolio is broadly diversified by this score.');
    return { score, label: score >= 80 ? 'Well diversified' : score >= 60 ? 'Needs attention' : 'Concentrated risk', factors };
  }

  rebalancing(allocation) {
    return allocation.sectors
      .filter((sector) => sector.weight > 35)
      .map((sector) => ({
        sector: sector.name,
        currentWeight: sector.weight,
        targetWeight: 35,
        action: `Avoid adding to ${sector.name} until other sectors catch up.`,
      }));
  }

  estimateTax(transactions) {
    const lots = {};
    let shortTermGain = 0;
    let longTermGain = 0;
    let realisedLoss = 0;
    const financialYearStart = new Date(new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1, 3, 1);

    [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach((transaction) => {
      const symbol = transaction.symbol;
      lots[symbol] ||= [];
      if (transaction.type === 'BUY') {
        lots[symbol].push({ quantity: Number(transaction.quantity), price: Number(transaction.price), date: new Date(transaction.date) });
        return;
      }
      if (transaction.type !== 'SELL' || new Date(transaction.date) < financialYearStart) return;
      let remaining = Number(transaction.quantity);
      while (remaining > 0 && lots[symbol].length) {
        const lot = lots[symbol][0];
        const quantity = Math.min(remaining, lot.quantity);
        const gain = inr((Number(transaction.price) - lot.price) * quantity);
        const heldDays = (new Date(transaction.date) - lot.date) / 86400000;
        if (gain < 0) realisedLoss += Math.abs(gain);
        else if (heldDays > 365) longTermGain += gain;
        else shortTermGain += gain;
        lot.quantity -= quantity;
        remaining -= quantity;
        if (lot.quantity === 0) lots[symbol].shift();
      }
    });
    const netShort = Math.max(0, shortTermGain - realisedLoss);
    const netLong = Math.max(0, longTermGain - Math.max(0, realisedLoss - shortTermGain));
    const taxableLong = Math.max(0, netLong - LTCG_EXEMPTION);
    const estimatedTax = Math.round(netShort * STCG_RATE + taxableLong * LTCG_RATE);
    return { financialYear: `${financialYearStart.getFullYear()}-${String(financialYearStart.getFullYear() + 1).slice(-2)}`, shortTermGain: netShort, longTermGain: netLong, realisedLoss, ltcgExemption: LTCG_EXEMPTION, estimatedTax, disclaimer: 'Estimate for qualifying Indian listed equity using FIFO; excludes cess, surcharge, STT, fees and personal tax circumstances.' };
  }

  stressTest(portfolios) {
    const totalValue = portfolios.reduce((sum, portfolio) => sum + Number(portfolio.totalValue || 0), 0);
    return [10, 20, 30].map((decline) => ({ decline, projectedValue: totalValue * (1 - decline / 100), loss: totalValue * decline / 100 }));
  }
}

module.exports = new InsightService();
