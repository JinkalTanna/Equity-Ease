import React, { useEffect, useState } from 'react';
import { AlertTriangle, HeartPulse, IndianRupee, ShieldAlert } from 'lucide-react';
import api from '../utils/api';
import { convertToINR, formatINR } from '../utils/currency';

const Insights = () => {
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/portfolio/insights')
      .then(({ data }) => setInsights(data))
      .catch(() => setError('We could not calculate insights right now. Please try again.'));
  }, []);

  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!insights) return <div className="p-8 text-center dark:text-gray-300">Calculating portfolio insights...</div>;

  const { health, allocation, rebalancing, tax, stressTest } = insights;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Portfolio Intelligence</h1>
        <p className="text-gray-500 dark:text-gray-400">Diversification, tax and downside scenarios in one view.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow lg:col-span-1">
          <div className="flex items-center gap-2 text-blue-600"><HeartPulse /><h2 className="font-bold">Portfolio health</h2></div>
          <div className="my-5 text-center">
            <p className="text-5xl font-bold text-gray-900 dark:text-white">{health.score}</p>
            <p className="text-sm text-gray-500">/ 100 · {health.label}</p>
          </div>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
            {health.factors.map((factor) => <li key={factor}>• {factor}</li>)}
          </ul>
        </section>

        <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow lg:col-span-2">
          <div className="flex items-center gap-2 text-amber-600"><AlertTriangle /><h2 className="font-bold text-gray-900 dark:text-white">Allocation & rebalancing</h2></div>
          {allocation.sectors.length ? <div className="mt-4 grid sm:grid-cols-2 gap-3">
            {allocation.sectors.map((sector) => <div key={sector.name} className="rounded border border-gray-200 dark:border-gray-700 p-3">
              <div className="flex justify-between text-sm"><span>{sector.name}</span><strong>{sector.weight}%</strong></div>
              <div className="mt-2 h-2 rounded bg-gray-200 dark:bg-gray-700"><div className="h-2 rounded bg-blue-600" style={{ width: `${Math.min(sector.weight, 100)}%` }} /></div>
            </div>)}
          </div> : <p className="mt-4 text-gray-500">Add holdings to see allocation.</p>}
          {rebalancing.length > 0 && <div className="mt-4 rounded bg-amber-50 dark:bg-amber-950/30 p-3 text-sm text-amber-800 dark:text-amber-200">
            {rebalancing.map((item) => <p key={item.sector}>{item.action} Current allocation: {item.currentWeight}%.</p>)}
          </div>}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center gap-2 text-green-600"><IndianRupee /><h2 className="font-bold text-gray-900 dark:text-white">India tax estimator</h2></div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-gray-500">Short-term gains</p><strong className="text-lg">{formatINR(tax.shortTermGain)}</strong></div>
            <div><p className="text-gray-500">Long-term gains</p><strong className="text-lg">{formatINR(tax.longTermGain)}</strong></div>
            <div><p className="text-gray-500">Realised losses</p><strong className="text-lg">{formatINR(tax.realisedLoss)}</strong></div>
            <div><p className="text-gray-500">Estimated tax</p><strong className="text-lg text-red-600">{formatINR(tax.estimatedTax)}</strong></div>
          </div>
          <p className="mt-4 text-xs text-gray-500">FY {tax.financialYear}. {tax.disclaimer}</p>
        </section>

        <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <div className="flex items-center gap-2 text-red-600"><ShieldAlert /><h2 className="font-bold text-gray-900 dark:text-white">Market fall simulator</h2></div>
          <div className="mt-4 space-y-3">
            {stressTest.map((scenario) => <div key={scenario.decline} className="flex items-center justify-between rounded border border-gray-200 dark:border-gray-700 p-3 text-sm">
              <span>If markets fall <strong>{scenario.decline}%</strong></span>
              <span className="text-right"><strong>{formatINR(convertToINR(scenario.projectedValue))}</strong><br /><span className="text-red-600">−{formatINR(convertToINR(scenario.loss))}</span></span>
            </div>)}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Insights;
