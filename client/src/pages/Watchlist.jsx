import React, { useEffect, useState } from 'react';
import { Bell, Search, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { convertToINR, formatINR } from '../utils/currency';

const Watchlist = () => {
  const [watchlist, setWatchlist] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [alertForm, setAlertForm] = useState({ symbol: '', targetPrice: '', condition: 'ABOVE', alertType: 'PRICE' });

  const load = async () => {
    try {
      const [watchlistResponse, alertsResponse] = await Promise.all([api.get('/watchlist'), api.get('/alerts')]);
      setWatchlist(watchlistResponse.data);
      setAlerts(alertsResponse.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const search = async (event) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;
    try { setSearchResult((await api.get(`/market/price/${searchQuery.trim()}`)).data); }
    catch { setSearchResult({ error: 'Stock not found or invalid symbol.' }); }
  };
  const add = async () => {
    await api.post('/watchlist', { symbol: searchResult.symbol });
    setMessage(`${searchResult.symbol} added to your watchlist.`); setSearchResult(null); setSearchQuery(''); load();
  };
  const remove = async (symbol) => { await api.delete(`/watchlist/${symbol}`); load(); };
  const createAlert = async (event) => {
    event.preventDefault();
    try {
      await api.post('/alerts', alertForm);
      setMessage('Smart alert is active. It is checked every five minutes.');
      setAlertForm({ symbol: '', targetPrice: '', condition: 'ABOVE', alertType: 'PRICE' }); load();
    } catch (error) { setMessage(error.response?.data?.message || 'Unable to create alert.'); }
  };
  const deleteAlert = async (id) => { await api.delete(`/alerts/${id}`); load(); };

  if (loading) return <div className="p-8 text-center dark:text-gray-300">Loading watchlist...</div>;
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <div><h1 className="text-2xl font-bold text-gray-900 dark:text-white">Watchlist & smart alerts</h1><p className="text-gray-500 dark:text-gray-400">Track prices and receive one-time price or daily-move signals.</p></div>
    {message && <div className="rounded bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-950 dark:text-blue-200">{message}</div>}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h2 className="font-bold text-gray-900 dark:text-white mb-3">Find a stock</h2>
        <form onSubmit={search} className="space-y-3"><div className="relative"><Search className="absolute left-3 top-3 text-gray-400" size={18}/><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-full rounded border p-2 pl-9 dark:bg-gray-700" placeholder="AAPL, TSLA…" /></div><button className="w-full rounded bg-blue-600 p-2 text-white">Search</button></form>
        {searchResult && <div className="mt-4 rounded border p-3 text-sm"><strong>{searchResult.symbol}</strong>{searchResult.error ? <p className="mt-1 text-red-600">{searchResult.error}</p> : <><p>{formatINR(convertToINR(searchResult.price))}</p><button onClick={add} className="mt-2 rounded bg-green-600 px-3 py-1 text-white">Add to watchlist</button></>}</div>}
      </section>
      <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow lg:col-span-2">
        <h2 className="font-bold text-gray-900 dark:text-white mb-3">Your watchlist</h2>
        {watchlist.length ? <div className="divide-y divide-gray-200 dark:divide-gray-700">{watchlist.map((item) => <div key={item.symbol} className="flex justify-between py-3"><div><strong>{item.symbol}</strong><p className={item.change >= 0 ? 'text-green-600 text-sm' : 'text-red-600 text-sm'}>{item.percentChange?.toFixed(2)}% today</p></div><div className="text-right"><p>{formatINR(convertToINR(item.price))}</p><button onClick={() => remove(item.symbol)} className="text-red-500"><Trash2 size={17}/></button></div></div>)}</div> : <p className="text-gray-500">No symbols yet.</p>}
      </section>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow"><div className="flex gap-2 items-center mb-3"><Bell className="text-blue-600"/><h2 className="font-bold text-gray-900 dark:text-white">Create smart alert</h2></div>
        <form onSubmit={createAlert} className="grid gap-3"><input required value={alertForm.symbol} onChange={(event) => setAlertForm({ ...alertForm, symbol: event.target.value.toUpperCase() })} className="rounded border p-2 dark:bg-gray-700" placeholder="Symbol" />
          <select value={alertForm.alertType} onChange={(event) => setAlertForm({ ...alertForm, alertType: event.target.value })} className="rounded border p-2 dark:bg-gray-700"><option value="PRICE">Price target</option><option value="DAILY_MOVE">Daily move (%)</option></select>
          <select value={alertForm.condition} onChange={(event) => setAlertForm({ ...alertForm, condition: event.target.value })} className="rounded border p-2 dark:bg-gray-700"><option value="ABOVE">Above</option><option value="BELOW">Below</option></select>
          <input required min="0.01" step="0.01" type="number" value={alertForm.targetPrice} onChange={(event) => setAlertForm({ ...alertForm, targetPrice: event.target.value })} className="rounded border p-2 dark:bg-gray-700" placeholder={alertForm.alertType === 'PRICE' ? 'Target price (USD)' : 'Move percentage'} />
          <button className="rounded bg-blue-600 p-2 text-white">Activate alert</button></form>
      </section>
      <section className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow"><h2 className="font-bold text-gray-900 dark:text-white mb-3">Active alerts</h2>{alerts.length ? <div className="space-y-2">{alerts.map((item) => <div key={item.id} className="flex justify-between rounded border p-3 text-sm"><span><strong>{item.symbol}</strong> · {item.alertType === 'DAILY_MOVE' ? 'daily move' : 'price'} {item.condition.toLowerCase()} {item.targetPrice}{item.alertType === 'DAILY_MOVE' ? '%' : ''}<br/><small className={item.isActive ? 'text-green-600' : 'text-gray-500'}>{item.isActive ? 'Active' : 'Triggered'}</small></span><button onClick={() => deleteAlert(item.id)} className="text-red-500"><Trash2 size={17}/></button></div>)}</div> : <p className="text-gray-500">No alerts yet.</p>}</section>
    </div>
  </div>;
};

export default Watchlist;
