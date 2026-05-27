import React from 'react';

export default function TabMerge({
  mergeStep, pagesList, draggedIndex, mergeDownloadUrl,
  triggerInsertFileAt, handleDragStart, handleDragOver, handleDrop,
  removePageFromList, sendToCompressionTab, resetMergeWorkspace, rotatePage
}) {
  if (mergeStep === 1) {
    return (
      <div className="max-w-xl mx-auto mt-16 text-center border-2 border-dashed border-slate-300 p-12 rounded-2xl bg-white shadow-xs">
        <p className="text-slate-500 text-sm font-bold mb-4">Mulai Gabung Berkas PDF bray!</p>
        <button onClick={() => triggerInsertFileAt(null)} className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-xl text-xs shadow-md transition-all">
          + Tambah File / Gambar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Grid Utama Halaman */}
      <div className="flex flex-wrap items-center justify-start gap-4 p-6 bg-slate-50 rounded-2xl border border-slate-200">
        {pagesList.map((page, index) => (
          <React.Fragment key={page.id}>
            {/* Kartu Preview Halaman */}
            <div
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(index)}
              className="bg-white border border-slate-200 p-3 rounded-xl shadow-xs w-48 relative transition-transform hover:scale-[1.02] cursor-grab active:cursor-grabbing"
            >
              <span className="absolute top-2 left-2 bg-slate-900/90 text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold tracking-wide">
                Hal {index + 1}
              </span>
              <span className={`absolute top-2 right-2 text-[8px] font-bold px-1 py-0.5 rounded ${page.type === 'pdf' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                {page.type.toUpperCase()}
              </span>
              
              <img
                src={page.previewUrl}
                style={{ transform: `rotate(${page.rotate}deg)` }}
                className="w-full h-36 object-contain bg-slate-50 rounded-lg mb-2 mt-4 border border-slate-100 transition-transform"
                alt=""
              />
              <p className="text-[10px] text-slate-400 font-mono truncate px-1">{page.fileName}</p>
              
              <div className="flex gap-2 mt-3 pt-2 border-t border-slate-50">
                <button onClick={() => rotatePage(page.id)} className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold py-1 rounded-md transition-colors">
                  🔄 Putar
                </button>
                <button onClick={() => removePageFromList(page.id)} className="bg-red-50 hover:bg-red-100 border border-red-100 text-red-600 text-[10px] font-bold px-2.5 rounded-md transition-colors">
                  Hapus
                </button>
              </div>
            </div>

            {/* FIX: Tombol Bulat "+" Di Sela-Sela Grid Halaman */}
            <button
              type="button"
              onClick={() => triggerInsertFileAt(index + 1)}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-400 hover:text-red-500 hover:border-red-300 hover:bg-red-50 shadow-2xs transition-all shrink-0"
              title="Sisipkan file di urutan ini"
            >
              +
            </button>
          </React.Fragment>
        ))}

        {/* Tombol Besar Tambah File Di Ujung Kanan */}
        <button
          type="button"
          onClick={() => triggerInsertFileAt(null)}
          className="w-48 h-[230px] border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center bg-white/60 hover:bg-white text-slate-400 hover:text-red-500 hover:border-red-300 shadow-2xs transition-all group"
        >
          <div className="w-10 h-10 rounded-full bg-slate-50 group-hover:bg-red-50 flex items-center justify-center text-lg font-bold border border-slate-200 group-hover:border-red-200 transition-colors">+</div>
          <span className="text-[11px] font-bold mt-2">Tambah File / Gambar</span>
        </button>
      </div>
    </div>
  );
}