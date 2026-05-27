import React, { useState, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  GripVertical, 
  Trash2, 
  RotateCw, 
  FileText, 
  Image as ImageIcon, 
  Download, 
  RefreshCw, 
  ArrowRight,
  FileDown,
  Clock,
  LayoutGrid,
  Zap,
  ChevronDown,
  Plus,
  ShieldCheck,
  Code,
  HeartCrack,
  Sparkles
} from 'lucide-react';

import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export default function App() {
  const [activeTab, setActiveTab] = useState('kompres'); 
  const [compressionLevel, setCompressionLevel] = useState('high'); 
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState('');
  const [fileInfo, setFileInfo] = useState(null);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [rawCompressFile, setRawCompressFile] = useState(null); 

  const [watermarkText, setWatermarkText] = useState('');

  const [mergeStep, setMergeStep] = useState(1); 
  const [pagesList, setPagesList] = useState([]); 
  const [mergeDownloadUrl, setMergeDownloadUrl] = useState(null);
  const [mergedBlob, setMergedBlob] = useState(null);

  const [toolMode, setToolMode] = useState('extract-text');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [toolFile, setToolFile] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [extractedImages, setExtractedImages] = useState([]);
  const [pdfPassword, setPdfPassword] = useState('');
  const [unlockedPdfUrl, setUnlockedPdfUrl] = useState(null);
  const [unlockedPdfName, setUnlockedPdfName] = useState('');
  const [toolProcessed, setToolProcessed] = useState(false);

  const [historyList, setHistoryList] = useState([]);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const fileInputRef = useRef(null);
  const insertIndexRef = useRef(null);
  const toolInputRef = useRef(null);
  const dropdownRef = useRef(null);

  const dropdownOptions = [
    {
      id: 'extract-text',
      label: 'Ekstrak Seluruh Teks Dokumen',
      description: 'Mengambil data karakter teks digital secara instan.',
      icon: <FileText className="w-4 h-4 text-rose-500" />
    },
    {
      id: 'extract-images',
      label: 'Ekstrak Foto / Gambar Tertanam',
      description: 'Memisahkan berkas gambar internal dari halaman dokumen.',
      icon: <ImageIcon className="w-4 h-4 text-rose-500" />
    },
    {
      id: 'remove-password',
      label: 'PDF Password Remover (Unlock Mode)',
      description: 'Menghilangkan kunci enkripsi dokumen terproteksi.',
      icon: <Zap className="w-4 h-4 text-rose-500" />
    }
  ];

  const selectedOption = dropdownOptions.find(opt => opt.id === toolMode) || dropdownOptions[0];

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const savedHistory = localStorage.getItem('pdf_utility_history');
    if (savedHistory) setHistoryList(JSON.parse(savedHistory));
  }, []);

  useEffect(() => {
    if (rawCompressFile) {
      processPdf(rawCompressFile);
    }
  }, [compressionLevel, watermarkText]);

  const addHistoryItem = (type, fileName, originalSize, finalSize = null) => {
    const newItem = {
      id: crypto.randomUUID(),
      type: type,
      fileName: fileName,
      originalSize: originalSize,
      finalSize: finalSize,
      timestamp: new Date().toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })
    };
    setHistoryList(prev => {
      const updated = [newItem, ...prev].slice(0, 20);
      localStorage.setItem('pdf_utility_history', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteHistoryItem = (id) => {
    setHistoryList(prev => {
      const updated = prev.filter(item => item.id !== id);
      localStorage.setItem('pdf_utility_history', JSON.stringify(updated));
      return updated;
    });
  };

  const clearAllHistory = () => {
    if (window.confirm('Yakin ingin menghapus semua riwayat aktivitas?')) {
      setHistoryList([]);
      localStorage.removeItem('pdf_utility_history');
    }
  };

  const loadAndExtractPages = async (files, insertAtPosition = null) => {
    setIsProcessing(true);
    setProcessingProgress('Memproses berkas ke grid organizer...');
    const newPagesExtracted = [];

    for (const file of files) {
      if (file.type === 'application/pdf') {
        try {
          const arrayBuffer = await file.arrayBuffer();
          const pdfInstance = await pdfjsLib.getDocument({ data: arrayBuffer.slice(0) }).promise;
          for (let i = 1; i <= pdfInstance.numPages; i++) {
            const page = await pdfInstance.getPage(i);
            const viewport = page.getViewport({ scale: 0.6 }); 
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            await page.render({ canvasContext: context, viewport: viewport }).promise;
            const previewUrl = canvas.toDataURL('image/jpeg', 0.85); 

            newPagesExtracted.push({
              id: crypto.randomUUID(),
              type: 'pdf',
              fileName: file.name,
              fileData: arrayBuffer, 
              pageIndex: i, 
              previewUrl: previewUrl,
              rotate: 0 
            });
          }
        } catch (err) {
          console.error(err);
          setErrorMessage(`Gagal membaca berkas PDF "${file.name}". File rusak atau terenkripsi bray!`);
        }
      } 
      else if (file.type.startsWith('image/')) {
        try {
          const reader = new FileReader();
          const previewUrl = await new Promise((resolve, reject) => {
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Gagal memuat struktur gambar"));
            reader.readAsDataURL(file);
          });

          newPagesExtracted.push({
            id: crypto.randomUUID(),
            type: 'image',
            fileName: file.name,
            fileData: previewUrl, 
            pageIndex: 1,
            previewUrl: previewUrl,
            rotate: 0 
          });
        } catch (err) {
          setErrorMessage(`Gagal memuat komponen gambar "${file.name}" bray.`);
        }
      } else {
        setErrorMessage(`Format file "${file.name}" tidak didukung! Masukkan PDF atau Gambar saja.`);
      }
    }

    if (newPagesExtracted.length > 0) {
      setPagesList(prev => {
        const updated = [...prev];
        if (insertAtPosition !== null && insertAtPosition !== undefined) {
          updated.splice(insertAtPosition, 0, ...newPagesExtracted);
        } else {
          updated.push(...newPagesExtracted);
        }
        return updated;
      });
      if (mergeStep === 1) setMergeStep(2);
    }
    setIsProcessing(false);
  };

  const handleMergeFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    loadAndExtractPages(files, insertIndexRef.current);
    insertIndexRef.current = null;
    if (e.target) e.target.value = ""; 
  };

  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault(); 
  };

  const handleDrop = (index) => {
    if (draggedIndex === null || draggedIndex === index) return;
    setPagesList(prev => {
      const updated = [...prev];
      const draggedItem = updated[draggedIndex];
      updated.splice(draggedIndex, 1);
      updated.splice(index, 0, draggedItem);
      return updated;
    });
    setDraggedIndex(null);
  };

  const rotatePage = (id) => {
    setPagesList(prev => prev.map(page => {
      if (page.id === id) {
        return { ...page, rotate: (page.rotate + 90) % 360 };
      }
      return page;
    }));
  };

  const removePageFromList = (id) => {
    setPagesList(prev => {
      const updated = prev.filter(page => page.id !== id);
      if (updated.length === 0) setMergeStep(1); 
      return updated;
    });
  };

  const triggerInsertFileAt = (index) => {
    insertIndexRef.current = index;
    fileInputRef.current?.click();
  };

  const resetMergeWorkspace = () => {
    setPagesList([]);
    setMergeStep(1);
    if (mergeDownloadUrl) URL.revokeObjectURL(mergeDownloadUrl);
    setMergeDownloadUrl(null);
    setMergedBlob(null);
  };

  const processMergePdf = async () => {
    if (pagesList.length === 0) return;
    setIsProcessing(true);
    setProcessingProgress('Menyusun lembar halaman baru...');
    
    try {
      let doc = null;
      const pdfInstancesCache = {};
      
      for (let i = 0; i < pagesList.length; i++) {
        const pageItem = pagesList[i];
        let canvas = null;
        let originalContentWidth = 0;
        let originalContentHeight = 0;
        
        if (pageItem.type === 'pdf') {
          let pdfInstance = pdfInstancesCache[pageItem.fileName];
          if (!pdfInstance) {
            const clonedBuffer = pageItem.fileData.slice(0);
            pdfInstance = await pdfjsLib.getDocument({ data: clonedBuffer }).promise;
            pdfInstancesCache[pageItem.fileName] = pdfInstance;
          }
          
          const page = await pdfInstance.getPage(pageItem.pageIndex);
          const originalViewport = page.getViewport({ scale: 1.0 });
          originalContentWidth = originalViewport.width;
          originalContentHeight = originalViewport.height;

          const viewport = page.getViewport({ scale: 2.0 });
          canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');

          if (pageItem.rotate === 90 || pageItem.rotate === 270) {
            canvas.height = viewport.width;
            canvas.width = viewport.height;
          } else {
            canvas.height = viewport.height;
            canvas.width = viewport.width;
          }

          context.translate(canvas.width / 2, canvas.height / 2);
          context.rotate((pageItem.rotate * Math.PI) / 180);

          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = viewport.width;
          tempCanvas.height = viewport.height;
          await page.render({ canvasContext: tempCanvas.getContext('2d'), viewport: viewport }).promise;

          context.drawImage(tempCanvas, -viewport.width / 2, -viewport.height / 2);
        } else {
          canvas = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
              const cnv = document.createElement('canvas');
              const ctx = cnv.getContext('2d');

              if (pageItem.rotate === 90 || pageItem.rotate === 270) {
                cnv.width = img.height;
                cnv.height = img.width;
                originalContentWidth = img.height;
                originalContentHeight = img.width;
              } else {
                cnv.width = img.width;
                cnv.height = img.height;
                originalContentWidth = img.width;
                originalContentHeight = img.height;
              }

              ctx.translate(cnv.width / 2, cnv.height / 2);
              ctx.drawImage(img, -img.width / 2, -img.height / 2);
              resolve(cnv);
            };
            img.onerror = () => reject(new Error("Gagal memuat biner gambar"));
            img.src = pageItem.fileData;
          });
        }

        const isLandscape = originalContentWidth > originalContentHeight;
        const pageOrientation = isLandscape ? 'l' : 'p';

        if (i === 0) {
          doc = new jsPDF({ orientation: pageOrientation, unit: 'px', format: [originalContentWidth, originalContentHeight] });
        } else {
          doc.addPage([originalContentWidth, originalContentHeight], pageOrientation);
        }

        const pdfPageWidth = doc.internal.pageSize.getWidth();
        const pdfPageHeight = doc.internal.pageSize.getHeight();
        
        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        doc.addImage(imgData, 'JPEG', 0, 0, pdfPageWidth, pdfPageHeight, undefined, 'FAST');
      }
      
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const totalSizeMb = (blob.size / (1024 * 1024)).toFixed(2);

      setMergedBlob(blob);
      setMergeDownloadUrl(url);
      setMergeStep(3); 
      addHistoryItem('Gabung', `Gabungan (${pagesList.length} Objek)`, `${totalSizeMb} MB`);
    } catch (error) {
      console.error(error);
      setErrorMessage('Gagal menyusun dokumen PDF bray!');
    } finally {
      setIsProcessing(false);
    }
  };

  const sendToCompressionTab = () => {
    if (!mergedBlob) return;
    const fileFromBlob = new File([mergedBlob], "hasil_gabungan.pdf", { type: "application/pdf" });
    setActiveTab('kompres');
    setRawCompressFile(fileFromBlob);
    setFileInfo({
      name: fileFromBlob.name,
      originalSize: (fileFromBlob.size / (1024 * 1024)).toFixed(2),
    });
    setDownloadUrl(null);
  };

  const handleCompressFileChange = async (e) => {
    const file = e.target.files[0] || e.dataTransfer?.files[0];
    if (!file || file.type !== 'application/pdf') return;
    
    setRawCompressFile(file); 
    setFileInfo({ name: file.name, originalSize: (file.size / (1024 * 1024)).toFixed(2) });
    setDownloadUrl(null);
    await processPdf(file);
  };

  const processPdf = async (file) => {
    setIsProcessing(true);
    setProcessingProgress('Mengompresi elemen gambar...');
    const origSize = (file.size / (1024 * 1024)).toFixed(2);
    
    try {
      const fileArrayBuffer = await file.arrayBuffer();
      const pdfInstance = await pdfjsLib.getDocument({ data: fileArrayBuffer }).promise;
      const totalPages = pdfInstance.numPages;
      
      let doc = null;
      let scale = 1.1;      
      let imgQuality = 0.35;  
      
      if (compressionLevel === 'medium') {
        scale = 1.35;
        imgQuality = 0.6;
      } else if (compressionLevel === 'low') {
        scale = 1.7;
        imgQuality = 0.8;
      }

      for (let i = 1; i <= totalPages; i++) {
        setProcessingProgress(`Mengompresi halaman ${i} dari ${totalPages}...`);
        
        const page = await pdfInstance.getPage(i);
        const originalViewport = page.getViewport({ scale: 1.0 });
        
        if (i === 1) {
          doc = new jsPDF({ orientation: originalViewport.width > originalViewport.height ? 'l' : 'p', unit: 'px', format: [originalViewport.width, originalViewport.height] });
        } else {
          doc.addPage([originalViewport.width, originalViewport.height], originalViewport.width > originalViewport.height ? 'l' : 'p');
        }

        const viewport = page.getViewport({ scale: scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({ canvasContext: context, viewport: viewport }).promise;
        const compressedImgData = canvas.toDataURL('image/jpeg', imgQuality);
        
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = doc.internal.pageSize.getHeight();
        doc.addImage(compressedImgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);

        if (watermarkText.trim() !== '') {
          doc.saveGraphicsState();
          doc.setTextColor(225, 29, 72);
          doc.setFontSize(Math.min(pdfWidth, pdfHeight) / 12); 
          doc.setGState(new doc.GState({ opacity: 0.2 })); 
          doc.text(watermarkText, pdfWidth / 2, pdfHeight / 2, {
            align: 'center',
            angle: 45
          });
          doc.restoreGraphicsState();
        }
      }

      let blob = doc.output('blob');
      
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      const url = URL.createObjectURL(blob);
      const actualCompressedSize = (blob.size / (1024 * 1024)).toFixed(2);
      
      setDownloadUrl(url);
      setFileInfo(prev => ({ ...prev, compressedSize: actualCompressedSize }));
      addHistoryItem(`Kompres (${compressionLevel.toUpperCase()})`, file.name, `${origSize} MB`, `${actualCompressedSize} MB`);
    } catch (error) {
      console.error(error);
      setErrorMessage('Gagal mengompres gambar PDF bray.');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetCompressWorkspace = () => {
    setRawCompressFile(null);
    setFileInfo(null);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setDownloadUrl(null);
    setCompressionLevel('high');
    setWatermarkText(''); 
  };

  const handleToolFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file || file.type !== 'application/pdf') {
      setErrorMessage('Format berkas wajib PDF bray!');
      return;
    }
    setToolFile(file);
    resetToolOutputs();
  };

  const resetToolOutputs = () => {
    setExtractedText('');
    extractedImages.forEach(img => URL.revokeObjectURL(img.url));
    setExtractedImages([]);
    if (unlockedPdfUrl) URL.revokeObjectURL(unlockedPdfUrl);
    setUnlockedPdfUrl(null);
    setUnlockedPdfName('');
    setPdfPassword('');
    setToolProcessed(false);
  };

  const triggerResetTool = () => {
    setToolFile(null);
    resetToolOutputs();
    if (toolInputRef.current) toolInputRef.current.value = "";
  };

  const executePdfExtraction = async () => {
    if (!toolFile) return;
    setIsProcessing(true);
    setProcessingProgress('Membedah struktur komponen internal PDF...');

    try {
      const arrayBuffer = await toolFile.arrayBuffer();
      let pdfInstance;
      
      if (toolMode === 'remove-password') {
        if (!pdfPassword) {
          setErrorMessage("Masukkan password PDF-nya terlebih dahulu bray!");
          setIsProcessing(false);
          return;
        }
        try {
          pdfInstance = await pdfjsLib.getDocument({ data: arrayBuffer, password: pdfPassword }).promise;
        } catch (pwdErr) {
          setErrorMessage("Password salah bray, coba cek lagi!");
          setIsProcessing(false);
          return;
        }
      } else {
        pdfInstance = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      }

      const totalPages = pdfInstance.numPages;

      if (toolMode === 'extract-text') {
        let fullCollectedText = '';
        for (let i = 1; i <= totalPages; i++) {
          setProcessingProgress(`Membaca teks halaman ${i} dari ${totalPages}...`);
          const page = await pdfInstance.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullCollectedText += `--- HALAMAN ${i} ---\n${pageText}\n\n`;
        }
        setExtractedText(fullCollectedText || 'Tidak ada teks digital bray.');
        addHistoryItem("Ekstrak Teks", toolFile.name, "-");
      } 
      else if (toolMode === 'extract-images') {
        const imagesFound = [];
        for (let i = 1; i <= totalPages; i++) {
          setProcessingProgress(`Memindai gambar di halaman ${i}...`);
          const page = await pdfInstance.getPage(i);
          const operatorList = await page.getOperatorList();
          
          for (let j = 0; j < operatorList.fnArray.length; j++) {
            if (operatorList.fnArray[j] === pdfjsLib.OPS.paintImageXObject || operatorList.fnArray[j] === pdfjsLib.OPS.paintInlineImageXObject) {
              try {
                const viewport = page.getViewport({ scale: 1.5 });
                const canvas = document.createElement('canvas');
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;
                await page.render({ canvasContext: context, viewport: viewport }).promise;
                
                const imgDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                imagesFound.push({
                  name: `extracted_img_hal${i}_asset${j}.jpg`,
                  url: imgDataUrl
                });
                break; 
              } catch (e) {
                console.log("Skip asset");
              }
            }
          }
        }
        setExtractedImages(imagesFound);
        if (imagesFound.length === 0) setErrorMessage("Gambar internal gak ditemukan bray.");
        addHistoryItem("Ekstrak Gambar", toolFile.name, "-");
      } 
      else if (toolMode === 'remove-password') {
        setProcessingProgress('Menghapus proteksi file...');
        let doc = null;
        
        for (let i = 1; i <= totalPages; i++) {
          const page = await pdfInstance.getPage(i);
          const originalViewport = page.getViewport({ scale: 1.0 });

          if (i === 1) {
            doc = new jsPDF({ orientation: originalViewport.width > originalViewport.height ? 'l' : 'p', unit: 'px', format: [originalViewport.width, originalViewport.height] });
          } else {
            doc.addPage([originalViewport.width, originalViewport.height], originalViewport.width > originalViewport.height ? 'l' : 'p');
          }

          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          await page.render({ canvasContext: context, viewport: viewport }).promise;
          
          const imgData = canvas.toDataURL('image/jpeg', 0.85);
          const width = doc.internal.pageSize.getWidth();
          const height = doc.internal.pageSize.getHeight();
          doc.addImage(imgData, 'JPEG', 0, 0, width, height);
        }
        
        const cleanBlob = doc.output('blob');
        setUnlockedPdfUrl(URL.createObjectURL(cleanBlob));
        setUnlockedPdfName(`${toolFile.name.replace('.pdf', '')}_unlocked.pdf`);
        addHistoryItem("Buka Proteksi", toolFile.name, "-");
      }

      setToolProcessed(true);
    } catch (err) {
      console.error(err);
      setErrorMessage("Gagal membedah dokumen PDF bray.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 font-sans text-zinc-100 antialiased selection:bg-rose-600/30">
      <input 
        type="file" 
        accept="application/pdf, image/jpeg, image/png, image/webp" 
        multiple 
        ref={fileInputRef} 
        onChange={handleMergeFilesChange} 
        className="hidden" 
      />

      {/* BRAND NEW NAVBAR (hate-pdf style) */}
      <nav className="sticky top-0 z-50 w-full bg-zinc-900 border-b border-zinc-800/80 backdrop-blur-md bg-opacity-95 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Logo Brand */}
            <div className="flex items-center gap-2 cursor-pointer select-none" onClick={() => setActiveTab('kompres')}>
              <HeartCrack className="w-6 h-6 text-[#e11d48] animate-pulse" />
              <span className="text-white font-black text-xl tracking-tighter">
                Hate<span className="text-[#e11d48]">PDF</span>
              </span>
            </div>

            {/* Desktop Navigation Links (Directly linked to Tabs) */}
            <div className="hidden md:flex space-x-1">
              {[
                { id: 'kompres', label: 'Compress PDF' },
                { id: 'merge', label: 'Merge & Organize' },
                { id: 'smart-tools', label: 'Smart Tools' },
                { id: 'history', label: `History (${historyList.length})` }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                    activeTab === item.id 
                      ? 'bg-[#e11d48] text-white shadow-lg shadow-rose-600/20' 
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Right Status Badge */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 text-emerald-400 font-mono text-[10px] uppercase font-bold py-1.5 px-3 rounded-xl shadow-inner">
                <ShieldCheck size={13} /> 100% Local Processing
              </div>
              
              {/* Contextual Action Button in Navbar */}
              {activeTab === 'merge' && mergeStep === 2 && (
                <button 
                  onClick={processMergePdf} 
                  className="bg-[#e11d48] text-white text-xs font-bold py-1.5 px-3.5 rounded-xl hover:bg-rose-700 transition flex items-center gap-1.5 shadow-lg shadow-rose-600/30 animate-bounce"
                >
                  <ArrowRight size={13} /> Gabung
                </button>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* MOBILE SCROLL NAVIGATION */}
      <div className="md:hidden w-full bg-zinc-900 border-b border-zinc-800/60 overflow-x-auto flex gap-2 p-2 scrollbar-none backdrop-blur-md">
        {[
          { id: 'kompres', label: 'Compress' },
          { id: 'merge', label: 'Merge / Sort' },
          { id: 'smart-tools', label: 'Smart Tools' },
          { id: 'history', label: `History (${historyList.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2 px-4 text-[11px] font-extrabold rounded-lg uppercase tracking-wide whitespace-nowrap transition-all ${
              activeTab === tab.id 
                ? 'bg-[#e11d48] text-white' 
                : 'bg-zinc-950 text-zinc-500 border border-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* GLOBAL BACKGROUND WORKER PROGRESS OVERLAY */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/85 z-50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
          <div className="w-12 h-12 border-4 border-[#e11d48] border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-rose-600/20"></div>
          <div className="flex items-center gap-2 bg-zinc-900 px-4 py-2 border border-zinc-800 rounded-xl">
            <Sparkles size={14} className="text-[#e11d48] animate-pulse" />
            <p className="text-xs font-mono font-bold text-zinc-300 tracking-wide">{processingProgress}</p>
          </div>
        </div>
      )}

      {/* ERROR HANDLER DIALOG MODAL */}
      {errorMessage && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-zinc-900 rounded-2xl max-w-sm w-full p-6 border border-zinc-800 shadow-2xl text-center">
            <div className="w-10 h-10 rounded-full bg-rose-950/50 border border-rose-800 flex items-center justify-center mx-auto mb-3">
              <HeartCrack size={18} className="text-[#e11d48]" />
            </div>
            <h3 className="font-black text-sm text-white uppercase tracking-wider mb-2">Gagal Eksekusi File</h3>
            <p className="text-xs text-zinc-400 mb-5 leading-relaxed">{errorMessage}</p>
            <button 
              onClick={() => setErrorMessage(null)} 
              className="w-full bg-[#e11d48] text-white font-bold text-xs py-2.5 rounded-xl hover:bg-rose-700 transition shadow-lg shadow-rose-600/10"
            >
              Mengerti, Bray
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER WORKSPACE */}
      <main className="flex-grow p-4 sm:p-8 max-w-5xl w-full mx-auto mt-2">
        
        {/* TAB 1: AREA KOMPRESI */}
        {activeTab === 'kompres' && (
          <div className="grid md:grid-cols-2 gap-8 items-center mt-4">
            <div className="space-y-5">
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl">
                <span className="text-[10px] font-black text-[#e11d48] tracking-widest uppercase block mb-1">COMPRESSION SUITE</span>
                <h1 className="text-2xl font-black text-white tracking-tight">Kecilkan Ukuran PDF</h1>
                <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                  Turunkan ukuran biner dokumen PDF lokal lo secara instan tanpa perlu upload file ke server cloud manapun bray.
                </p>
              </div>
              
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
                <span className="text-[10px] font-black text-zinc-400 block tracking-wider uppercase">1. Pilih Profil Kompresi:</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'high', label: 'Extreme', desc: 'Ukuran Terkecil' },
                    { id: 'medium', label: 'Medium', desc: 'Saran Kualitas' },
                    { id: 'low', label: 'Regular', desc: 'Ukuran Normal' }
                  ].map((level) => (
                    <button 
                      key={level.id} 
                      disabled={!rawCompressFile}
                      onClick={() => setCompressionLevel(level.id)} 
                      className={`p-2.5 rounded-xl text-xs font-bold transition-all border flex flex-col items-center justify-center ${
                        !rawCompressFile 
                          ? 'bg-zinc-900/40 text-zinc-700 border-zinc-800/40 cursor-not-allowed' 
                          : compressionLevel === level.id 
                            ? 'bg-[#e11d48] text-white border-[#e11d48] shadow-lg shadow-rose-600/10' 
                            : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:bg-zinc-800'
                      }`}
                    >
                      <span>{level.label}</span>
                      <span className={`text-[8px] mt-0.5 font-medium ${compressionLevel === level.id ? 'text-rose-200' : 'text-zinc-600'}`}>{level.desc}</span>
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <span className="text-[10px] font-black text-zinc-400 block mb-1.5 tracking-wider uppercase">2. Watermark Teks Kustom (Opsional):</span>
                  <input
                    type="text"
                    disabled={!rawCompressFile}
                    placeholder={rawCompressFile ? "Ketik teks (Contoh: RAHASIA)" : "Kunci aktif setelah file diunggah..."}
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-xs rounded-xl focus:outline-none focus:border-zinc-700 text-white disabled:opacity-40 transition-all font-mono"
                  />
                </div>
                
                {rawCompressFile && (
                  <button 
                    onClick={resetCompressWorkspace} 
                    className="text-xs font-bold w-full py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:bg-zinc-800/80 text-zinc-400 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <RefreshCw size={12} /> Ganti Dokumen Kerja
                  </button>
                )}
              </div>
            </div>

            {/* DROPZONE AREA */}
            <div className="flex flex-col items-center justify-center w-full">
              {!downloadUrl ? (
                <label className="w-full border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-2xl p-10 text-center cursor-pointer bg-zinc-900 transition-all block group relative shadow-2xl">
                  <input type="file" accept="application/pdf" onChange={handleCompressFileChange} className="hidden" />
                  <div className="w-14 h-14 bg-zinc-950 rounded-2xl border border-zinc-800 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 group-hover:border-rose-900 transition-all duration-200 shadow-inner">
                    <FileDown className="text-zinc-500 group-hover:text-[#e11d48] transition-colors" size={24} />
                  </div>
                  <p className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">Seret File PDF ke Sini bray</p>
                  <p className="text-[11px] text-zinc-500 mt-1 max-w-xs mx-auto">Atau klik untuk menelusuri berkas dari komputer lokal</p>
                </label>
              ) : (
                <div className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center shadow-2xl space-y-4">
                  <div className="w-12 h-12 bg-rose-950/30 border border-rose-900/40 text-[#e11d48] rounded-xl flex items-center justify-center mx-auto">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-zinc-200 truncate px-4 max-w-xs mx-auto">{fileInfo?.name}</h3>
                    <div className="flex items-center justify-center gap-3 text-[10px] font-mono font-bold text-zinc-500 mt-2 bg-zinc-950 py-2 px-3 rounded-xl w-fit mx-auto border border-zinc-800/60">
                      <span>Awal: <span className="text-zinc-400">{fileInfo?.originalSize} MB</span></span>
                      <span className="text-zinc-800">•</span>
                      <span>Hasil: <span className="text-emerald-400">{fileInfo?.compressedSize} MB</span></span>
                    </div>
                  </div>
                  <a 
                    href={downloadUrl} 
                    download={`compressed_${fileInfo?.name || 'document.pdf'}`}
                    className="w-full bg-[#e11d48] text-white font-bold text-xs py-3 px-4 rounded-xl hover:bg-rose-700 transition-all block uppercase tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-rose-600/10 active:scale-[0.99]"
                  >
                    <Download size={14} /> Unduh Hasil Kompresi
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GABUNG & STRUKTUR HALAMAN */}
        {activeTab === 'merge' && (
          <div className="space-y-4 mt-2">
            {mergeStep === 1 ? (
              <div className="max-w-md mx-auto text-center bg-zinc-900 border border-zinc-800 p-10 rounded-2xl shadow-2xl">
                <div className="w-12 h-12 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center justify-center mx-auto mb-4">
                  <LayoutGrid className="text-zinc-400" size={20} />
                </div>
                <h2 className="text-base font-black text-white tracking-wide">Workspace Pengatur Halaman</h2>
                <p className="text-zinc-500 text-xs mt-1 mb-6 max-w-xs mx-auto leading-relaxed">
                  Gabungkan lembaran dokumen PDF atau selipkan file gambar JPEG/PNG ke dalam satu berkas PDF baru secara visual bray.
                </p>
                <button 
                  onClick={() => triggerInsertFileAt(null)}
                  className="bg-[#e11d48] text-white text-xs font-bold py-3 px-5 rounded-xl hover:bg-rose-700 transition-all uppercase tracking-wide flex items-center gap-2 mx-auto shadow-xl shadow-rose-600/10"
                >
                  <Plus size={15} strokeWidth={2.5} /> Unggah File Pertama
                </button>
              </div>
            ) : mergeStep === 2 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800/80 p-4 rounded-xl">
                  <div className="text-xs text-zinc-400">
                    Total Lembaran: <strong className="text-white font-mono font-bold">{pagesList.length} Hal</strong>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={resetMergeWorkspace} className="bg-zinc-950 border border-zinc-800 text-zinc-400 text-xs font-bold py-2 px-4 rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-1.5">
                      <RefreshCw size={13} /> Reset
                    </button>
                    <button onClick={processMergePdf} className="bg-[#e11d48] text-white text-xs font-bold py-2 px-4 rounded-xl hover:bg-rose-700 transition-all flex items-center gap-1.5 shadow-lg shadow-rose-600/10">
                      <ArrowRight size={13} /> Kompilasi & Gabung
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-start gap-4 p-5 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl min-h-[350px]">
                  {pagesList.map((page, index) => (
                    <React.Fragment key={page.id}>
                      <div 
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDrop={() => handleDrop(index)}
                        className={`w-32 bg-zinc-900 border rounded-xl p-2 relative group transition-all select-none shadow-md ${
                          draggedIndex === index ? 'opacity-10 border-dashed border-[#e11d48]' : 'border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950 border border-zinc-800 rounded-md p-1 cursor-grab text-zinc-400">
                          <GripVertical size={12} />
                        </div>
                        <div className="absolute top-2 right-2 bg-black/85 text-zinc-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-md border border-zinc-800">
                          {page.type === 'pdf' ? `P.${page.pageIndex}` : 'IMG'}
                        </div>
                        <div className="w-full h-36 bg-zinc-950 rounded-lg border border-zinc-800/50 overflow-hidden flex items-center justify-center p-1.5 mt-4 mb-2">
                          <img 
                            src={page.previewUrl} 
                            alt="preview content" 
                            style={{ transform: `rotate(${page.rotate}deg)` }}
                            className="max-w-full max-h-full object-contain pointer-events-none transition-transform duration-150"
                          />
                        </div>
                        <p className="text-[9px] text-zinc-500 font-mono truncate mb-2 text-center px-1" title={page.fileName}>{page.fileName}</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button onClick={() => rotatePage(page.id)} className="bg-zinc-950 border border-zinc-800 text-zinc-400 rounded-lg py-1.5 flex items-center justify-center hover:bg-zinc-800 transition-colors">
                            <RotateCw size={11} />
                          </button>
                          <button onClick={() => removePageFromList(page.id)} className="bg-zinc-950 border border-zinc-800 text-rose-500 rounded-lg py-1.5 flex items-center justify-center hover:bg-zinc-800 transition-colors">
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>

                      {/* BUTTON PLUS SISIPAN TENGAH GRID */}
                      <button 
                        onClick={() => triggerInsertFileAt(index + 1)}
                        className="w-7 h-7 rounded-full bg-zinc-900 hover:bg-[#e11d48] text-zinc-400 hover:text-white shadow-xl flex items-center justify-center transition-all border border-zinc-800 hover:border-[#e11d48] self-center"
                        title="Sisipkan berkas di posisi ini bray"
                      >
                        <Plus size={13} strokeWidth={3} />
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-sm mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center shadow-2xl space-y-4">
                <div className="w-12 h-12 bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 rounded-xl flex items-center justify-center mx-auto shadow-inner">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">Penyusunan Berkas Selesai!</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Semua objek halaman berhasil disatukan bray.</p>
                </div>
                <div className="space-y-2">
                  <a 
                    href={mergeDownloadUrl} 
                    download="hasil_organisir_gabungan.pdf"
                    className="w-full bg-[#e11d48] text-white font-bold text-xs py-2.5 px-4 rounded-xl hover:bg-rose-700 transition-all block text-center uppercase tracking-wide shadow-lg shadow-rose-600/10"
                  >
                    <Download size={13} className="inline mr-1" /> Unduh Hasil Gabung
                  </a>
                  <button 
                    onClick={sendToCompressionTab}
                    className="w-full bg-zinc-950 text-zinc-300 font-bold text-xs py-2.5 px-4 rounded-xl hover:bg-zinc-800 transition-all block border border-zinc-800"
                  >
                    Oper ke Tab Kompresi
                  </button>
                  <button onClick={resetMergeWorkspace} className="text-[10px] text-zinc-500 hover:text-zinc-300 pt-2 block mx-auto transition-colors">
                    Buka Workspace Baru
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SMART TOOLS */}
        {activeTab === 'smart-tools' && (
          <div className="max-w-xl mx-auto space-y-4 mt-2">
            <div className="relative" ref={dropdownRef}>
              <span className="text-[10px] font-black text-zinc-400 block mb-1.5 uppercase tracking-wider">Pilih Metode Kerja Tool:</span>
              <button 
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full bg-zinc-900 border border-zinc-800 px-4 py-3 rounded-xl flex items-center justify-between text-left focus:outline-none shadow-xl transition-all"
              >
                <div className="flex items-center gap-3">
                  {selectedOption.icon}
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wide">{selectedOption.label}</h4>
                    <p className="text-[10px] text-zinc-500 font-medium mt-0.5">{selectedOption.description}</p>
                  </div>
                </div>
                <ChevronDown size={14} className={`text-zinc-500 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute z-30 mt-2 w-full bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden py-1 divide-y divide-zinc-800/60">
                  {dropdownOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setToolMode(option.id);
                        setIsDropdownOpen(false);
                        triggerResetTool();
                      }}
                      className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-zinc-850 transition"
                    >
                      {option.icon}
                      <div>
                        <h4 className={`text-xs font-bold ${toolMode === option.id ? 'text-[#e11d48]' : 'text-zinc-200'}`}>{option.label}</h4>
                        <p className="text-[10px] text-zinc-500 font-medium">{option.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
              {!toolFile ? (
                <label className="w-full border-2 border-dashed border-zinc-800 rounded-xl p-8 text-center cursor-pointer bg-zinc-950/40 hover:bg-zinc-950 block transition group shadow-inner">
                  <input type="file" ref={toolInputRef} accept="application/pdf" onChange={handleToolFileSelect} className="hidden" />
                  <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center mx-auto mb-2.5 text-zinc-500 group-hover:text-white transition-colors">
                    <FileText size={18} />
                  </div>
                  <p className="text-xs font-bold text-zinc-300">Pilih Berkas PDF Sasaran</p>
                </label>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-zinc-950 border border-zinc-850 p-3 rounded-xl">
                    <span className="text-xs font-mono font-bold text-zinc-300 truncate max-w-[280px]">{toolFile.name}</span>
                    <button onClick={triggerResetTool} className="text-[10px] font-black text-[#e11d48] uppercase bg-zinc-900 px-2.5 py-1.5 rounded-lg border border-zinc-800 transition-all hover:bg-zinc-800">
                      Ganti File
                    </button>
                  </div>

                  {toolMode === 'remove-password' && !toolProcessed && (
                    <input 
                      type="password"
                      placeholder="Masukkan kata sandi / password file asli bray..."
                      value={pdfPassword}
                      onChange={(e) => setPdfPassword(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-xs rounded-xl text-white focus:outline-none focus:border-zinc-700 font-mono shadow-inner"
                    />
                  )}

                  {!toolProcessed && (
                    <button 
                      onClick={executePdfExtraction}
                      className="w-full bg-[#e11d48] text-white font-bold text-xs py-3 px-4 rounded-xl hover:bg-rose-700 transition uppercase tracking-wide shadow-lg shadow-rose-600/10"
                    >
                      Eksekusi Modul Sekarang
                    </button>
                  )}

                  {toolProcessed && (
                    <div className="border-t border-zinc-800 pt-4 space-y-3">
                      {toolMode === 'extract-text' && (
                        <>
                          <textarea 
                            readOnly
                            value={extractedText}
                            className="w-full h-44 p-3 bg-zinc-950 text-zinc-400 font-mono text-[11px] rounded-xl border border-zinc-850/80 resize-none focus:outline-none"
                          />
                          <button 
                            onClick={() => { navigator.clipboard.writeText(extractedText); alert('Teks berhasil disalin ke clipboard bray!'); }}
                            className="text-[10px] font-black uppercase tracking-wider bg-zinc-950 text-zinc-300 border border-zinc-800 py-2 px-3 rounded-xl hover:bg-zinc-800 transition-colors ml-auto block"
                          >
                            Salin Hasil Teks
                          </button>
                        </>
                      )}

                      {toolMode === 'extract-images' && (
                        <div className="grid grid-cols-3 gap-2.5">
                          {extractedImages.map((img, i) => (
                            <div key={i} className="bg-zinc-950 border border-zinc-850 rounded-xl p-2 flex flex-col justify-between items-center shadow-inner">
                              <img src={img.url} alt="extracted asset" className="h-20 object-contain mb-2 rounded border border-zinc-900" />
                              <a href={img.url} download={img.name} className="w-full bg-zinc-900 text-zinc-300 text-center text-[9px] font-bold py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800 transition-colors">
                                Download
                              </a>
                            </div>
                          ))}
                        </div>
                      )}

                      {toolMode === 'remove-password' && unlockedPdfUrl && (
                        <div className="bg-zinc-950 p-4 rounded-xl text-center max-w-xs mx-auto border border-zinc-850 shadow-inner">
                          <p className="text-[11px] text-zinc-400 mb-3">Enkripsi Berhasil Diurai & Dicabut.</p>
                          <a href={unlockedPdfUrl} download={unlockedPdfName} className="bg-emerald-600 text-white font-bold text-xs py-2 px-4 rounded-xl inline-flex items-center gap-1.5 hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/10">
                            <Download size={13} /> Unduh PDF Bebas Proteksi
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: LOG HISTORY */}
        {activeTab === 'history' && (
          <div className="max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-zinc-400">Log Aktivitas Sandbox</h2>
              {historyList.length > 0 && (
                <button onClick={clearAllHistory} className="text-[#e11d48] text-[10px] font-black uppercase bg-rose-950/20 px-2.5 py-1.5 rounded-lg border border-rose-900/30 hover:bg-rose-950/40 transition">
                  Hapus Riwayat
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <p className="text-center py-8 text-zinc-600 font-medium text-xs">Belum ada riwayat berkas yang diproses bray.</p>
            ) : (
              <div className="divide-y divide-zinc-800 max-h-[320px] overflow-y-auto pr-1">
                {historyList.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between group">
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-md bg-zinc-950 text-zinc-400 border border-zinc-850 uppercase flex-shrink-0">
                        {item.type}
                      </span>
                      <div className="truncate">
                        <p className="text-xs font-bold text-zinc-200 truncate" title={item.fileName}>{item.fileName}</p>
                        <p className="text-[9px] font-mono text-zinc-500 mt-0.5">{item.timestamp}</p>
                      </div>
                    </div>
                    <button onClick={() => deleteHistoryItem(item.id)} className="text-zinc-600 hover:text-[#e11d48] p-1.5 opacity-0 group-hover:opacity-100 transition duration-150">
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* BRAND NEW FOOTER (hate-pdf style layout) */}
      <footer className="w-full bg-zinc-900 border-t border-zinc-800/80 py-12 px-4 sm:px-6 lg:px-8 mt-auto shadow-2xl">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Kolom 1: Brand & Filosofi Brutalisme */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 select-none">
              <HeartCrack className="w-5 h-5 text-[#e11d48]" />
              <span className="text-white font-extrabold text-base tracking-tight">
                Hate<span className="text-[#e11d48]">PDF</span>
              </span>
            </div>
            <p className="text-zinc-500 text-xs leading-relaxed">
              Karena ngurus berkas PDF harusnya gak ribet dan gak perlu bayar langganan mahal bray. Diolah 100% aman langsung di browser komputer lo.
            </p>
          </div>

          {/* Kolom 2: Daftar Fitur Tersedia */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-300">Modul Fitur</h4>
            <ul className="space-y-1.5 text-xs text-zinc-500 font-medium">
              <li><button onClick={() => setActiveTab('kompres')} className="hover:text-rose-500 transition-colors">Kompresi Ukuran Biner</button></li>
              <li><button onClick={() => setActiveTab('merge')} className="hover:text-rose-500 transition-colors">Gabung & Sortir Dokumen</button></li>
              <li><button onClick={() => { setActiveTab('smart-tools'); setToolMode('extract-text'); }} className="hover:text-rose-500 transition-colors">Ekstrak Karakter Teks</button></li>
              <li><button onClick={() => { setActiveTab('smart-tools'); setToolMode('extract-images'); }} className="hover:text-rose-500 transition-colors">Pemisah File Gambar</button></li>
            </ul>
          </div>

          {/* Kolom 3: Kebijakan Privasi */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-300">Privasi Sandbox</h4>
            <ul className="space-y-1.5 text-xs text-zinc-500 font-medium">
              <li className="flex items-center gap-1 text-emerald-500/80"><ShieldCheck size={12} /> 100% Client-Side</li>
              <li>Sistem Sandboxed API</li>
              <li>Zero Cloud Upload Logs</li>
              <li>Local Browser Garbage-Collector</li>
            </ul>
          </div>

        </div>

        {/* Garis batas bawah */}
        <div className="max-w-7xl mx-auto border-t border-zinc-800/60 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-[11px] font-mono text-zinc-600">
            &copy; {new Date().getFullYear()} HatePDF Suite. All files handled completely inside your machine.
          </p>
          <p className="text-[11px] text-zinc-500 font-medium flex items-center gap-1">
            Made with <span className="text-[#e11d48] animate-pulse">💔</span> for PDFs kimyon.
          </p>
        </div>
      </footer>

    </div>
  );
}