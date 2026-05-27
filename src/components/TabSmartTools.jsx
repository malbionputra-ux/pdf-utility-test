import React from 'react';

export default function TabSmartTools({
  dropdownRef, isDropdownOpen, setIsDropdownOpen,
  toolMode, setToolMode, resetToolOutputs, toolInputRef, toolFile, triggerResetTool,
  pdfPassword, setPdfPassword, toolProcessed, executePdfExtraction, handleToolFileSelect,
  extractedText, extractedImages, unlockedPdfUrl, unlockedPdfName, zipDownloadUrl
}) {
  
  // List opsi kustom dengan ikon SVG modern inline
  const dropdownOptions = [
    {
      id: 'extract-text',
      label: 'Ekstrak Seluruh Teks Dokumen',
      description: 'Mengambil data karakter teks digital secara instan.',
      icon: (
        <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      id: 'pdf-to-images',
      label: 'PDF ke Kumpulan Gambar Halaman (.Zip)',
      description: 'Konversi render lembar PDF langsung jadi file Jpeg bray.',
      icon: (
        <svg className="w-5 h-5 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a1 1 0 011.414 0L16 17m0 0l1.414-1.414a1 1 0 011.414 0M11 11a2 2 0 100-4 2 2 0 000 4v3a2 2 0 002 2h3" />
        </svg>
      )
    },
    {
      id: 'extract-images',
      label: 'Ekstrak Foto / Gambar Tertanam',
      description: 'Memisahkan berkas gambar internal dari halaman dokumen.',
      icon: (
        <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a1 1 0 011.414 0L16 17m0 0l1.414-1.414a1 1 0 011.414 0M11 11a2 2 0 100-4 2 2 0 000 4v3a2 2 0 002 2h3m-4.586-1.586l-4.586 4.586" />
        </svg>
      )
    }
  ];

  const currentOption = dropdownOptions.find(opt => opt.id === toolMode) || dropdownOptions[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6 mt-4">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 grid sm:grid-cols-2 gap-6 items-center shadow-xs">
        <div className="relative" ref={dropdownRef}>
          <label className="text-[11px] font-bold text-slate-400 block mb-2 tracking-wide uppercase">Pilih Mode Fitur Lokal:</label>
          <button
            type="button" onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full flex items-center justify-between bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-left text-xs font-bold hover:bg-slate-100/70 transition-all focus:outline-none"
          >
            <div className="flex items-center gap-3">
              <span className="p-1.5 bg-white rounded-lg shadow-2xs border border-slate-100">
                {currentOption.icon}
              </span>
              <p className="text-slate-800 font-bold">{currentOption.label}</p>
            </div>
            <svg className={`w-4 h-4 text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isDropdownOpen && (
            <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden divide-y divide-slate-100">
              {dropdownOptions.map((option) => {
                const isTarget = option.id === toolMode;
                return (
                  <button
                    key={option.id} type="button"
                    onClick={() => { setToolMode(option.id); resetToolOutputs(); setIsDropdownOpen(false); }}
                    className={`w-full flex items-start gap-3.5 p-4 text-left transition-all hover:bg-slate-50 ${isTarget ? 'bg-slate-50/80' : ''}`}
                  >
                    <span className="p-2 bg-slate-50 rounded-xl border border-transparent">{option.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold ${isTarget ? 'text-red-600' : 'text-slate-700'}`}>{option.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{option.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="text-xs text-slate-400 leading-relaxed sm:pl-4 border-l border-slate-100 py-1">
          🚀 <span className="font-bold text-slate-600">Smart Features:</span> Saring teks digital, simpan per halaman jadi format JPEG murni, atau ekstrak aset gambar tersembunyi secara offline dan super aman bray!
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-xs space-y-4">
          <input type="file" ref={toolInputRef} accept="application/pdf" onChange={handleToolFileSelect} className="hidden" />
          
          {!toolFile ? (
            <div onClick={() => toolInputRef.current?.click()} className="border border-dashed border-slate-200 p-8 rounded-xl cursor-pointer hover:bg-slate-50">
              <p className="text-slate-400 text-xs">Pilih berkas PDF Target bray</p>
            </div>
          ) : (
            <div className="p-4 border rounded-xl bg-slate-50 text-left relative">
              <button onClick={triggerResetTool} className="absolute top-2 right-2 text-slate-400 hover:text-red-500">✕</button>
              <p className="text-xs font-bold truncate pr-6">{toolFile.name}</p>
              <p className="text-[10px] text-slate-400">{(toolFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
          )}

          <button disabled={!toolFile} onClick={executePdfExtraction} className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl text-xs disabled:opacity-40">
            Eksekusi Fitur Lokal ⚡
          </button>
        </div>

        <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 min-h-[250px] shadow-xs">
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Hasil Pemrosesan:</h3>
          
          {!toolProcessed ? (
            <p className="text-xs text-slate-400 italic">Belum ada data yang diproses bray.</p>
          ) : (
            <div className="space-y-4">
              {toolMode === 'extract-text' && (
                <textarea readOnly value={extractedText} className="w-full h-64 font-mono text-[11px] p-3 bg-slate-50 border rounded-xl focus:outline-none" />
              )}

              {toolMode === 'pdf-to-images' && zipDownloadUrl && (
                <div className="p-4 bg-sky-50 text-center rounded-xl border border-sky-100 mb-2">
                  <a href={zipDownloadUrl} download="hatepdf_pages_images.zip" className="bg-sky-600 text-white font-bold text-xs py-2.5 px-5 rounded-xl inline-block shadow">
                    📥 Download Semua Gambar Halaman (.ZIP)
                  </a>
                </div>
              )}

              {(toolMode === 'extract-images' || toolMode === 'pdf-to-images') && (
                <div className="grid grid-cols-3 gap-4 max-h-72 overflow-y-auto p-2 bg-slate-50 rounded-xl">
                  {extractedImages.map((img, i) => (
                    <div key={i} className="border rounded-lg bg-white p-2 text-center">
                      <img src={img.url} className="h-24 mx-auto object-contain mb-2" alt="" />
                      <a href={img.url} download={img.name} className="text-[10px] text-blue-500 font-bold block hover:underline">Download</a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}