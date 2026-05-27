import React, { useState } from 'react';

export default function TabHistory({ historyList, clearAllHistory, deleteHistoryItem }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  const filteredItems = historyList.filter(item => {
    const matchesSearch = item.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'ALL' || item.type.toUpperCase() === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 shadow-xs">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h2 className="text-sm font-bold text-slate-800">Riwayat Berkas Terkini</h2>
        {historyList.length > 0 && (
          <button onClick={clearAllHistory} className="text-xs font-bold text-red-500 hover:underline">Hapus Semua</button>
        )}
      </div>

      {/* Input Pencarian & Dropdown Filter Kategori Minimalis */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <input 
          type="text" placeholder="Cari nama file di riwayat..." 
          value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
          className="sm:col-span-2 text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300"
        />
        <select 
          value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-slate-600 font-medium"
        >
          <option value="ALL">Semua Aktivitas</option>
          <option value="KOMPRES">Kompres</option>
          <option value="GABUNG">Gabung PDF</option>
          <option value="SMARTTOOL">Smart Tools</option>
        </select>
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-12 text-slate-400 italic text-xs">Riwayat tidak ditemukan bray.</div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredItems.map((item) => (
            <div key={item.id} className="py-3.5 flex justify-between items-center text-xs hover:bg-slate-50/50 px-2 rounded-lg transition-colors">
              <div className="flex items-center gap-2">
                <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-md text-[10px] tracking-wide uppercase">{item.type}</span>
                <span className="font-medium text-slate-800 truncate max-w-xs sm:max-w-md">{item.fileName}</span>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-400 font-mono">
                <span>{item.finalSize ? `${item.originalSize} ➔ ${item.finalSize}` : item.originalSize}</span>
                <button onClick={() => deleteHistoryItem(item.id)} className="text-slate-400 hover:text-red-500 font-sans transition-colors text-sm">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}