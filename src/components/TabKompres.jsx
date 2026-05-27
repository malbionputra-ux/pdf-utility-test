import React from 'react';

export default function TabKompres({ 
  rawCompressFile, compressionLevel, setCompressionLevel, resetCompressWorkspace, 
  fileInfo, downloadUrl, handleCompressFileChange, watermarkText, setWatermarkText 
}) {
  return (
    <div className="grid md:grid-cols-2 gap-12 items-center max-w-5xl mx-auto mt-6">
      <div className="space-y-6">
        <div>
          <span className="text-xs font-bold tracking-wider text-red-500 uppercase block mb-1">KOMPRES PDF</span>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Kecilkan Ukuran Berkas</h1>
          <p className="text-slate-500 text-xs">Pilih dokumen bray, biar kita press ukurannya biar enteng.</p>
        </div>
        
        <div className="space-y-3">
          <span className="text-[11px] font-bold text-slate-400 block">PILIH TINGKAT KOMPRESI:</span>
          <div className="grid grid-cols-3 gap-3">
            {['high', 'medium', 'low'].map((id) => (
              <button 
                key={id} disabled={!rawCompressFile}
                onClick={() => setCompressionLevel(id)} 
                className={`py-3 px-2 rounded-xl text-xs font-bold transition-all capitalize ${
                  !rawCompressFile ? 'bg-slate-200 text-slate-400 cursor-not-allowed' :
                  compressionLevel === id ? 'bg-red-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {id === 'high' ? 'High' : id === 'medium' ? 'Medium' : 'Low'}
              </button>
            ))}
          </div>
        </div>

        {/* Fitur Watermark Modern Minimalis */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-400 block">TAMBAH WATERMARK TEKS (OPSIONAL):</span>
          <input 
            type="text" 
            placeholder="Contoh: SALINAN DOKUMEN / CONFIDENTIAL" 
            value={watermarkText} 
            onChange={(e) => setWatermarkText(e.target.value)}
            className="w-full text-xs p-3.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-800"
          />
        </div>

        <button 
          disabled={!rawCompressFile} onClick={resetCompressWorkspace} 
          className="text-xs font-bold px-4 py-2.5 rounded-xl border text-red-500 bg-white border-red-200 hover:bg-red-50 disabled:opacity-30"
        >
          Reset & Ganti File
        </button>
      </div>

      <div className="bg-white border border-slate-200 p-10 rounded-2xl min-h-[280px] flex flex-col justify-center shadow-xs">
        {fileInfo ? (
          <div className="text-center space-y-4">
            <h4 className="text-xs font-bold text-slate-800 truncate max-w-xs mx-auto">{fileInfo.name}</h4>
            <p className="text-xs text-slate-400 font-mono bg-slate-50 py-2 rounded-lg max-w-xs mx-auto">
              {fileInfo.originalSize} MB ➔ {fileInfo.compressedSize ? `${fileInfo.compressedSize} MB` : 'Mengompresi...'}
            </p>
            {downloadUrl && (
              <a href={downloadUrl} download={`compressed_${fileInfo.name}`} className="inline-flex items-center bg-red-600 text-white text-xs font-bold py-3 px-6 rounded-xl shadow hover:bg-red-700 transition mx-auto">
                Download Hasil
              </a>
            )}
          </div>
        ) : (
          <label className="text-center cursor-pointer border border-dashed border-slate-200 p-8 rounded-xl block hover:bg-slate-50">
            <input type="file" accept="application/pdf" onChange={handleCompressFileChange} className="hidden" />
            <p className="text-slate-400 text-xs">Pilih atau seret dokumen PDF ke sini bray.</p>
          </label>
        )}
      </div>
    </div>
  );
}