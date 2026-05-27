import React from 'react';

export default function Header({ activeTab, mergeStep, resetMergeWorkspace, processMergePdf }) {
  return (
    <header className="sticky top-0 z-50 bg-white flex items-center justify-between px-10 py-4 border-b border-slate-200 shadow-xs">
      <div className="flex items-center gap-2.5 font-extrabold text-xl text-red-600 tracking-wider">
        <svg className="w-6 h-6 text-red-600 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        HATE PDF
      </div>
      
      {activeTab === 'merge' && mergeStep === 2 && (
        <div className="flex gap-2">
          <button onClick={resetMergeWorkspace} className="bg-slate-200 text-slate-700 text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-slate-300 transition flex items-center gap-1.5">
            Reset Workspace
          </button>
          <button onClick={processMergePdf} className="bg-blue-600 text-white text-xs font-bold py-2.5 px-6 rounded-xl shadow-md hover:bg-blue-700 transition flex items-center gap-1.5">
            Selesai & Gabungkan ➔
          </button>
        </div>
      )}
    </header>
  );
}