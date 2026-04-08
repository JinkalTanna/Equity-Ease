import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import { Trash2, Search, Bell, TrendingUp, TrendingDown } from 'lucide-react';

const Watchlist = () => {
    const [watchlist, setWatchlist] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null); // Simple mock search for now
    const [loading, setLoading] = useState(true);
    const [showAlertModal, setShowAlertModal] = useState(false);
    const [alertForm, setAlertForm] = useState({ symbol: '', targetPrice: '', condition: 'ABOVE' });

    const handleCreateAlert = async (e) => {
        e.preventDefault();
        try {
            await api.post('/alerts', alertForm);
            alert('Alert set successfully!');
            setShowAlertModal(false);
        } catch (err) {
            alert('Failed to set alert');
        }
    };

    const fetchWatchlist = async () => {
        try {
            const { data } = await api.get('/watchlist');
            setWatchlist(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWatchlist();
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (searchQuery.length > 0) {
            setSearchResults(null); // Reset previous results
            try {
                // We use the price endpoint to "validate" and get current price
                const { data } = await api.get(`/market/price/${searchQuery}`);
                if (data && data.price) {
                    setSearchResults(data);
                } else {
                    setSearchResults({ error: 'Stock not found' });
                }
            } catch (err) {
                setSearchResults({ error: 'Stock not found or invalid symbol' });
            }
        }
    };

    const addToWatchlist = async () => {
        if (!searchResults || searchResults.error) return;
        try {
            await api.post('/watchlist', { symbol: searchResults.symbol });
            setSearchQuery('');
            setSearchResults(null);
            fetchWatchlist();
        } catch (err) {
            alert('Failed to add to watchlist');
        }
    };

    const removeFromWatchlist = async (symbol) => {
        try {
            await api.delete(`/watchlist/${symbol}`);
            fetchWatchlist();
        } catch (err) {
            alert('Failed to remove');
        }
    };

    // Alert modal state could be added here

    if (loading) return <div className="p-8 text-center dark:text-gray-300">Loading Watchlist...</div>;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">My Watchlist</h1>

            <div className="flex flex-col md:flex-row gap-6">

                {/* Search / Add */}
                <div className="w-full md:w-1/3 bg-white dark:bg-gray-800 p-6 rounded-lg shadow h-fit">
                    <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Add Stock</h2>
                    <form onSubmit={handleSearch} className="mb-4 relative">
                        <input
                            type="text"
                            placeholder="Search Symbol (e.g. AAPL)"
                            className="w-full p-2 pl-10 border rounded dark:bg-gray-700 dark:text-white dark:border-gray-600 focus:ring-2 focus:ring-blue-500"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                        <button type="submit" className="mt-2 w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">Search</button>
                    </form>

                    {searchResults && !searchResults.error && (
                        <div className="border border-gray-200 dark:border-gray-700 rounded p-4 bg-gray-50 dark:bg-gray-700">
                            <div className="flex justify-between items-center mb-2">
                                <span className="font-bold text-gray-900 dark:text-white">{searchResults.symbol}</span>
                                <span className="font-medium text-gray-900 dark:text-white">${searchResults.price}</span>
                            </div>
                            <button
                                onClick={addToWatchlist}
                                className="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700 font-medium"
                            >
                                Add to Watchlist
                            </button>
                        </div>
                    )}
                    {searchResults && searchResults.error && (
                        <p className="text-red-500 text-center">{searchResults.error}</p>
                    )}
                </div>

                {/* List */}
                <div className="w-full md:w-2/3">
                    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
                        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                            {watchlist.length > 0 ? watchlist.map((item) => (
                                <li key={item.symbol} className="px-6 py-4 flex flex-col md:flex-row justify-between items-center hover:bg-gray-50 dark:hover:bg-gray-700 transition duration-150 ease-in-out">
                                    <div className="flex items-center w-full md:w-auto mb-2 md:mb-0">
                                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-bold">
                                            {item.symbol[0]}
                                        </div>
                                        <div className="ml-4">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white">{item.symbol}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Stock</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-6">
                                        <div className="text-right">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white">${item.price}</p>
                                            <p className={`text-xs flex items-center justify-end ${item.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {item.change >= 0 ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
                                                {item.change >= 0 ? '+' : ''}{item.percentChange}%
                                            </p>
                                        </div>

                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => {
                                                    setAlertForm({ symbol: item.symbol, targetPrice: item.price, condition: 'ABOVE' });
                                                    setShowAlertModal(true);
                                                }}
                                                className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                                            >
                                                <Bell size={20} />
                                            </button>
                                            <button
                                                onClick={() => removeFromWatchlist(item.symbol)}
                                                className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            )) : (
                                <li className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">
                                    Your watchlist is empty.
                                </li>
                            )}
                        </ul>
                    </div>
                </div >
            </div >

            {/* Alert Modal */}
            {
                showAlertModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl max-w-sm w-full">
                            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Set Alert for {alertForm.symbol}</h3>
                            <form onSubmit={handleCreateAlert}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Condition</label>
                                    <select
                                        value={alertForm.condition}
                                        onChange={(e) => setAlertForm({ ...alertForm, condition: e.target.value })}
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:text-white"
                                    >
                                        <option value="ABOVE">Price Goes Above</option>
                                        <option value="BELOW">Price Goes Below</option>
                                    </select>
                                </div>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Target Price</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={alertForm.targetPrice}
                                        onChange={(e) => setAlertForm({ ...alertForm, targetPrice: e.target.value })}
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:text-white"
                                        required
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowAlertModal(false)}
                                        className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                                    >
                                        Set Alert
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default Watchlist;
