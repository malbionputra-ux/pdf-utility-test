import React, { useState, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
// Import icon modern untuk tombol dan tab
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
  Trash,
  Clock,
  LayoutGrid,
  Zap,
  ChevronDown,
  Plus // Ditambahkan untuk ikon plus bulat yang lebih rapi
} from 'lucide-react';

// Worker lokal bawaan paket npm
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

  // State untuk Teks Watermark Kustom pada Kompresi
  const [watermarkText, setWatermarkText] = useState('');

  // State Manajemen Alur Kerja Merge & Organize
  const [mergeStep, setMergeStep] = useState(1); 
  const [pagesList, setPagesList] = useState([]); 
  const [mergeDownloadUrl, setMergeDownloadUrl] = useState(null);
  const [mergedBlob, setMergedBlob] = useState(null);

  // State Fitur Smart PDF Tools (Custom Dropdown Integration)
  const [toolMode, setToolMode] = useState('extract-text');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [toolFile, setToolFile] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [extractedImages, setExtractedImages] = useState([]);
  const [pdfPassword, setPdfPassword] = useState('');
  const [unlockedPdfUrl, setUnlockedPdfUrl] = useState(null);
  const [unlockedPdfName, setUnlockedPdfName] = useState('');
  const [toolProcessed, setToolProcessed] = useState(false);

  // State untuk Fitur History
  const [historyList, setHistoryList] = useState([]);

  // State tracking untuk fitur drag-and-drop halaman
  const [draggedIndex, setDraggedIndex] = useState(null);

  // State baru untuk Pop-up Error Gagal Upload
  const [errorMessage, setErrorMessage] = useState(null);

  const fileInputRef = useRef(null);
  const insertIndexRef = useRef(null);
  const toolInputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Daftar Opsi Dropdown Custom Modern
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
      id: 'extract-images',
      label: 'Ekstrak Foto / Gambar Tertanam',
      description: 'Memisahkan berkas gambar internal dari halaman dokumen.',
      icon: (
        <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a1 1 0 011.414 0L16 17m0 0l1.414-1.414a1 1 0 011.414 0M11 11a2 2 0 100-4 2 2 0 000 4v3a2 2 0 002 2h3m-4.586-1.586l-4.586 4.586" />
        </svg>
      )
    },
    {
      id: 'remove-password',
      label: 'PDF Password Remover (Unlock Mode)',
      description: 'Menghilangkan kunci enkripsi dokumen terproteksi.',
      icon: (
        <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
        </svg>
      )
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

  // Memicu re-proses kompresi jika level kompresi ATAU teks watermark berubah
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
          setErrorMessage(`Gagal membaca berkas PDF "${file.name}". File mungkin rusak atau dilindungi password bray!`);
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
        setErrorMessage(`Format file "${file.name}" tidak didukung bray! Masukkan PDF atau Gambar saja.`);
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
              ctx.rotate((pageItem.rotate * Math.PI) / 180);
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
      addHistoryItem('Gabung', `Gabungan (${pagesList.length} Hal/Objek)`, `${totalSizeMb} MB`);
    } catch (error) {
      console.error("Detail teknis kegagalan:", error);
      setErrorMessage('Gagal menyusun dokumen PDF. Silakan coba file gambar/PDF yang lain bray!');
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
      let scale = 1.2;      
      let imgQuality = 0.4;  
      
      if (compressionLevel === 'medium') {
        scale = 1.4;
        imgQuality = 0.65;
      } else if (compressionLevel === 'low') {
        scale = 1.8;
        imgQuality = 0.85;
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
          doc.setTextColor(150, 150, 150);
          doc.setFontSize(Math.min(pdfWidth, pdfHeight) / 10); 
          doc.setGState(new doc.GState({ opacity: 0.25 })); 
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
    <div className="min-h-screen bg-[#f3f4f6] font-sans text-slate-800 antialiased pb-24">
      {/* Input File Multifungsi */}
      <input 
        type="file" 
        accept="application/pdf, image/jpeg, image/png, image/webp" 
        multiple 
        ref={fileInputRef} 
        onChange={handleMergeFilesChange} 
        className="hidden" 
      />

      {/* Header Utama */}
      <header className="sticky top-0 z-50 bg-white flex items-center justify-between px-10 py-4 border-b border-slate-200 shadow-xs">
        <div className="flex items-center gap-2.5 font-extrabold text-xl text-red-600 tracking-wider">
          <svg 
            className="w-6 h-6 text-red-600 animate-pulse flex-shrink-0" 
            viewBox="0 0 24 24" 
            fill="currentColor" 
            stroke="currentColor" 
            strokeWidth="1"
          >
            {/* Sisi Kiri Hati */}
            <path d="M12 6c-1.5-2-4.5-2.5-6.5-1-2 1.5-2.5 4.5-1 6.5l7.5 7.5 1-1V15l-1-1v-2l1.5-1.5L11 9l1-1V6z" />
            
            {/* Sisi Kanan Hati */}
            <path d="M12 6v2l-1 1 1.5 1.5L11 12v2l1 1v3.5l7.5-7.5c1.5-2 1-5-1-6.5-2-1.5-5-1-6.5 1z" />
            
            {/* Garis Retakan Tengah (Efek Patah) */}
            <path 
              d="M12 5l-1 3 1.5 1.5L11 12v2l1 1" 
              fill="none" 
              stroke="white" 
              strokeWidth="1.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />
          </svg>
          HATE PDF
        </div>
        {activeTab === 'merge' && mergeStep === 2 && (
          <div className="flex gap-2">
            <button onClick={resetMergeWorkspace} className="bg-slate-200 text-slate-700 text-xs font-bold py-2.5 px-4 rounded-xl hover:bg-slate-300 transition flex items-center gap-1.5">
              <RefreshCw size={14} />
              Reset Workspace
            </button>
            <button onClick={processMergePdf} className="bg-red-500 text-white text-xs font-bold py-2.5 px-6 rounded-xl shadow-md hover:bg-red-600 transition flex items-center gap-1.5">
              <ArrowRight size={14} />
              Selesai & Gabungkan 
            </button>
          </div>
        )}
      </header>

      {/* Navigasi Utama */}
      <div className="bg-white border-b border-slate-200 px-10 flex gap-8">
        {[
          { id: 'kompres', label: 'Kompres PDF', icon: <FileDown size={15} /> },
          { id: 'merge', label: 'Organisir & Gabung', icon: <LayoutGrid size={15} /> },
          { id: 'smart-tools', label: 'Smart PDF Tools', icon: <Zap size={15} /> },
          { id: 'history', label: `Riwayat (${historyList.length})`, icon: <Clock size={15} /> }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-3.5 text-xs font-bold tracking-wider uppercase border-b-2 transition-all flex items-center gap-2 ${
              activeTab === tab.id ? 'border-red-500 text-red-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Universal Loader Modal */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/60 z-50 flex flex-col items-center justify-center text-white backdrop-blur-xs">
          <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold tracking-wide text-slate-100">{processingProgress}</p>
        </div>
      )}

      {/* Pop-up Modal Error Upload Modern */}
      {errorMessage && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <svg className="w-6 h-6 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h3 className="font-extrabold text-base tracking-wide uppercase">Gagal Proses Berkas</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-5">{errorMessage}</p>
            <button 
              onClick={() => setErrorMessage(null)} 
              className="w-full bg-slate-900 text-white font-bold text-xs py-3 px-4 rounded-xl hover:bg-slate-800 transition shadow-sm uppercase tracking-wider"
            >
              Oke, Siap Bray
            </button>
          </div>
        </div>
      )}

      <main className="p-8 max-w-[1700px] mx-auto">
        
        {/* TAB: KOMPRES PDF */}
        {activeTab === 'kompres' && (
          <div className="grid md:grid-cols-2 gap-12 items-center max-w-5xl mx-auto mt-6">
            <div>
              <span className="text-xs font-bold tracking-wider text-red-500 uppercase block mb-1">KOMPRES PDF</span>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Kecilkan Ukuran Berkas</h1>
              <p className="text-slate-500 text-xs mb-6">Pilih dokumen lo bray, biar kita press ukurannya biar enteng.</p>
              
              <div className="space-y-4">
                <span className="text-[11px] font-bold text-slate-400 block">PILIH TINGKAT KOMPRESI:</span>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'high', label: 'High (Paling Kecil)' },
                    { id: 'medium', label: 'Medium (Sedang)' },
                    { id: 'low', label: 'Low (Normal)' }
                  ].map((level) => (
                    <button 
                      key={level.id} 
                      disabled={!rawCompressFile}
                      onClick={() => setCompressionLevel(level.id)} 
                      className={`py-3 px-2 rounded-xl text-xs font-bold transition-all ${
                        !rawCompressFile 
                          ? 'bg-slate-200 text-slate-400 opacity-50 cursor-not-allowed border border-transparent' 
                          : compressionLevel === level.id 
                            ? 'bg-red-600 text-white shadow-md' 
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {level.label}
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <span className="text-[11px] font-bold text-slate-400 block mb-1.5">TAMBAHKAN WATERMARK TEKS (KUSTOM):</span>
                  <input
                    type="text"
                    disabled={!rawCompressFile}
                    placeholder={rawCompressFile ? "Contoh: SALINAN DOKUMEN / INTERNAL" : "Pilih file terlebih dahulu bray..."}
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full bg-white border border-slate-200 px-3.5 py-2.5 text-xs rounded-xl focus:outline-none focus:border-red-500 disabled:bg-slate-100 disabled:text-slate-400 transition-colors"
                  />
                </div>
                
                <button 
                  disabled={!rawCompressFile}
                  onClick={resetCompressWorkspace} 
                  className={`text-xs font-bold px-4 py-2.5 rounded-xl transition mt-2 border flex items-center gap-1.5 mx-auto sm:mx-0 ${
                    !rawCompressFile 
                      ? 'bg-slate-200 text-slate-400 opacity-50 cursor-not-allowed border-transparent' 
                      : 'text-red-500 bg-white border-red-200 hover:bg-red-50'
                  }`}
                >
                  <RefreshCw size={13} />
                  Reset Dokumen
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center">
              {!downloadUrl ? (
                <label className="w-full max-w-md border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center cursor-pointer bg-white hover:border-red-500 hover:bg-red-50/20 transition-all shadow-xs group">
                  <input type="file" accept="application/pdf" onChange={handleCompressFileChange} className="hidden" />
                  <FileDown className="mx-auto text-slate-400 group-hover:text-red-500 transition mb-4" size={44} />
                  <p className="text-sm font-extrabold text-slate-800 mb-1">Pilih atau Seret Berkas PDF</p>
                  <p className="text-[11px] text-slate-400">Mendukung dokumen digital hingga ratusan halaman</p>
                </label>
              ) : (
                <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                    <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 mb-1 truncate px-4">{fileInfo?.name}</h3>
                  <div className="flex items-center justify-center gap-4 text-xs font-medium text-slate-500 mb-6 mt-2 bg-slate-50 py-2 px-4 rounded-xl w-fit mx-auto">
                    <span>Awal: <strong className="text-slate-700">{fileInfo?.originalSize} MB</strong></span>
                    <span className="text-slate-300">|</span>
                    <span>Hasil: <strong className="text-emerald-600">{fileInfo?.compressedSize} MB</strong></span>
                  </div>
                  <a 
                    href={downloadUrl} 
                    download={`compressed_${fileInfo?.name || 'document.pdf'}`}
                    className="w-full bg-emerald-600 text-white font-bold text-xs py-3.5 px-6 rounded-xl hover:bg-emerald-700 transition shadow-md shadow-emerald-600/10 uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Download size={14} />
                    Unduh PDF Hasil Press
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ORGANISIR & GABUNG */}
        {activeTab === 'merge' && (
          <div>
            {mergeStep === 1 ? (
              <div className="max-w-xl mx-auto text-center mt-12 bg-white border border-slate-200 p-12 rounded-3xl shadow-xs">
                <LayoutGrid className="mx-auto text-slate-300 mb-4" size={48} />
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mb-2">Workspace Penyusun Halaman</h2>
                <p className="text-slate-500 text-xs mb-6 max-w-sm mx-auto leading-relaxed">Kamu bisa mengombinasikan banyak file PDF maupun file gambar sekaligus, lalu mengatur ulang urutan halamannya secara visual bray.</p>
                <button 
                  onClick={() => triggerInsertFileAt(null)}
                  className="bg-red-500 text-white text-xs font-bold py-3.5 px-8 rounded-xl shadow-md shadow-red-600/10 hover:bg-red-600 transition uppercase tracking-wider mx-auto flex items-center gap-2"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  Mulai Masukkan File
                </button>
              </div>
            ) : mergeStep === 2 ? (
              <div className="space-y-6">
                {/* Grid Lembar Halaman Workspace */}
                <div className="flex flex-wrap items-center justify-start gap-4 p-6 bg-white border border-slate-200 rounded-3xl min-h-[400px]">
                  {pagesList.map((page, index) => (
                    <React.Fragment key={page.id}>
                      {/* Kartu Preview Item Halaman */}
                      <div 
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragOver={(e) => handleDragOver(e, index)}
                        onDrop={() => handleDrop(index)}
                        className={`w-44 bg-slate-50 border rounded-2xl p-2 relative group transition-all duration-200 select-none ${
                          draggedIndex === index ? 'opacity-30 border-dashed border-red-400 scale-95' : 'border-slate-200 shadow-xs hover:border-slate-300 hover:-translate-y-0.5'
                        }`}
                      >
                        {/* Drag Handle Overlay */}
                        <div className="absolute top-3 left-3 z-10 opacity-0 group-hover:opacity-100 transition bg-white/90 border border-slate-200 rounded-lg p-1 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600">
                          <GripVertical size={13} />
                        </div>

                        {/* Indikator Nomor & Tipe */}
                        <div className="absolute top-3 right-3 z-10 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                          {page.type === 'pdf' ? `Hal ${page.pageIndex}` : 'IMG'}
                        </div>

                        {/* Konten Gambar Miniatur Preview */}
                        <div className="w-full h-48 bg-white border border-slate-100 rounded-xl overflow-hidden flex items-center justify-center relative mb-2">
                          <img 
                            src={page.previewUrl} 
                            alt="preview" 
                            style={{ transform: `rotate(${page.rotate}deg)` }}
                            className="max-w-full max-h-full object-contain pointer-events-none transition-transform duration-200"
                          />
                        </div>

                        {/* Informasi File Sumber */}
                        <p className="text-[10px] text-slate-500 truncate font-medium px-1 mb-2 text-center" title={page.fileName}>
                          {page.fileName}
                        </p>

                        {/* Tombol Aksi Item Kard */}
                        <div className="grid grid-cols-2 gap-1 px-1">
                          <button 
                            onClick={() => rotatePage(page.id)}
                            className="bg-white border border-slate-200 text-slate-600 rounded-xl py-1.5 flex items-center justify-center hover:bg-slate-100 transition"
                            title="Putar Halaman 90 Derajat"
                          >
                            <RotateCw size={11} />
                          </button>
                          <button 
                            onClick={() => removePageFromList(page.id)}
                            className="bg-white border border-red-200 text-red-500 rounded-xl py-1.5 flex items-center justify-center hover:bg-red-50 transition"
                            title="Hapus Lembar Ini"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>

                      {/* TOMBOL SISIPKAN HALAMAN - UPDATE JADI BULAT MODERN */}
                      <button 
                        onClick={() => triggerInsertFileAt(index + 1)}
                        className="w-10 h-10 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-md flex items-center justify-center transform hover:scale-110 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 self-center mx-1 group"
                        title="Sisipkan berkas baru di posisi ini bray"
                      >
                        <Plus size={18} strokeWidth={2.5} className="group-hover:rotate-90 transition-transform duration-200" />
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              /* Merge Sukses Done State */
              <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center mt-6">
                <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-100">
                  <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="font-extrabold text-base text-slate-900 mb-1">Penyusunan Berkas Selesai!</h3>
                <p className="text-xs text-slate-400 mb-6 px-4">Semua urutan halaman dan rotasi objek telah dikunci ke dalam file biner baru bray.</p>
                
                <div className="space-y-2.5">
                  <a 
                    href={mergeDownloadUrl} 
                    download="hasil_organisir_gabungan.pdf"
                    className="w-full bg-red-500 text-white font-bold text-xs py-3.5 px-6 rounded-xl hover:bg-red-600 transition shadow-md shadow-red-600/10 uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Download size={14} />
                    Unduh Dokumen Hasil Gabung
                  </a>
                  <button 
                    onClick={sendToCompressionTab}
                    className="w-full bg-slate-100 text-slate-700 font-bold text-xs py-3 px-6 rounded-xl hover:bg-slate-200 transition uppercase tracking-wider flex items-center justify-center gap-2 border border-slate-200/60"
                  >
                    <FileDown size={14} />
                    Oper Berkas ke Tab Kompresi
                  </button>
                  <button 
                    onClick={resetMergeWorkspace}
                    className="w-full bg-white text-slate-400 font-bold text-xs py-2.5 px-6 rounded-xl hover:text-slate-600 transition uppercase tracking-wider block text-center"
                  >
                    Buka Lembaran Baru
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: SMART PDF TOOLS */}
        {activeTab === 'smart-tools' && (
          <div className="max-w-3xl mx-auto mt-4">
            
            {/* Custom Modern Dropdown Selector */}
            <div className="mb-6 relative" ref={dropdownRef}>
              <span className="text-[11px] font-bold text-slate-400 block mb-1.5 uppercase tracking-wider">PILIH STRATEGI MULTI-TOOL:</span>
              <button 
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full bg-white border border-slate-200 px-4 py-3.5 rounded-2xl flex items-center justify-between text-left focus:outline-none focus:border-slate-400 shadow-xs transition"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl flex-shrink-0">
                    {selectedOption.icon}
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 tracking-wide">{selectedOption.label}</h4>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{selectedOption.description}</p>
                  </div>
                </div>
                <ChevronDown size={16} className={`text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDropdownOpen && (
                <div className="absolute z-30 mt-2 w-full bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden py-1 animate-fadeIn">
                  {dropdownOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setToolMode(option.id);
                        setIsDropdownOpen(false);
                        triggerResetTool();
                      }}
                      className={`w-full px-4 py-3 flex items-center gap-3.5 text-left transition hover:bg-slate-50 ${toolMode === option.id ? 'bg-slate-50/70' : ''}`}
                    >
                      <div className="p-2 bg-white border border-slate-100 rounded-xl flex-shrink-0 shadow-3xs">
                        {option.icon}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${toolMode === option.id ? 'text-red-600 font-extrabold' : 'text-slate-800'}`}>{option.label}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{option.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Area Input File & Parameter Tool */}
            <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
              {!toolFile ? (
                <label className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center cursor-pointer bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400 block transition group">
                  <input type="file" ref={toolInputRef} accept="application/pdf" onChange={handleToolFileSelect} className="hidden" />
                  <FileText className="mx-auto text-slate-300 group-hover:text-slate-500 transition mb-3" size={36} />
                  <p className="text-xs font-extrabold text-slate-800 mb-0.5">Pilih Target Dokumen PDF</p>
                  <p className="text-[10px] text-slate-400 font-medium">Satu dokumen khusus untuk dipreteli strukturnya</p>
                </label>
              ) : (
                <div className="space-y-6">
                  {/* Informasi File Terpilih */}
                  <div className="flex items-center justify-between bg-slate-50/70 border border-slate-200/60 p-4 rounded-xl">
                    <div className="flex items-center gap-2.5 truncate max-w-md">
                      <FileText className="text-slate-400 flex-shrink-0" size={18} />
                      <span className="text-xs font-bold text-slate-800 truncate">{toolFile.name}</span>
                    </div>
                    <button onClick={triggerResetTool} className="text-[10px] font-extrabold text-red-500 hover:text-red-600 uppercase tracking-wider bg-white px-3 py-1.5 rounded-lg border border-red-100">
                      Ganti Berkas
                    </button>
                  </div>

                  {/* Input Parameter Tambahan Jika Proteksi Password Mode */}
                  {toolMode === 'remove-password' && !toolProcessed && (
                    <div className="bg-amber-50/40 border border-amber-200/70 p-4 rounded-xl space-y-2">
                      <label className="text-[10px] font-extrabold text-amber-800 block uppercase tracking-wide">Kunci Enkripsi (Password Masuk):</label>
                      <input 
                        type="password"
                        placeholder="Ketik password file asli di sini bray..."
                        value={pdfPassword}
                        onChange={(e) => setPdfPassword(e.target.value)}
                        className="w-full bg-white border border-slate-200 px-3.5 py-2.5 text-xs rounded-xl focus:outline-none focus:border-amber-500 transition-colors"
                      />
                    </div>
                  )}

                  {/* Trigger Eksekusi */}
                  {!toolProcessed && (
                    <button 
                      onClick={executePdfExtraction}
                      className="w-full bg-slate-900 text-white font-bold text-xs py-3.5 px-6 rounded-xl hover:bg-slate-800 transition shadow-md uppercase tracking-wider flex items-center justify-center gap-1.5"
                    >
                      Eksekusi Perintah Tool Now
                    </button>
                  )}

                  {/* AREA OUTPUT MATANG */}
                  {toolProcessed && (
                    <div className="border-t border-slate-100 pt-5 space-y-4">
                      <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wide">HASIL OUTPUT EKSTRAKSI:</span>
                      
                      {/* Output Mode Ekstrak Teks */}
                      {toolMode === 'extract-text' && (
                        <div className="space-y-3">
                          <textarea 
                            readOnly
                            value={extractedText}
                            className="w-full h-64 p-4 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl border border-slate-800 focus:outline-none resize-none leading-relaxed shadow-inner"
                          />
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(extractedText);
                              alert('Teks berhasil disalin ke clipboard bray!');
                            }}
                            className="text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 py-2.5 px-4 rounded-xl transition flex items-center gap-1.5 ml-auto"
                          >
                            Salin Seluruh Teks
                          </button>
                        </div>
                      )}

                      {/* Output Mode Ekstrak Gambar */}
                      {toolMode === 'extract-images' && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          {extractedImages.map((img, i) => (
                            <div key={i} className="bg-slate-50 border border-slate-200 rounded-2xl p-2 flex flex-col justify-between items-center shadow-3xs">
                              <div className="w-full h-32 bg-white rounded-xl overflow-hidden border border-slate-100 flex items-center justify-center p-1 mb-2">
                                <img src={img.url} alt="extracted asset" className="max-w-full max-h-full object-contain" />
                              </div>
                              <a 
                                href={img.url} 
                                download={img.name}
                                className="w-full bg-white text-slate-700 border border-slate-200 text-center text-[10px] font-extrabold py-2 px-2 rounded-lg hover:bg-slate-100 transition flex items-center justify-center gap-1 uppercase tracking-wide"
                              >
                                <Download size={11} /> Download
                              </a>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Output Mode Unlock Password */}
                      {toolMode === 'remove-password' && unlockedPdfUrl && (
                        <div className="bg-emerald-50/30 border border-emerald-200/60 p-6 rounded-2xl text-center max-w-sm mx-auto">
                          <svg className="w-10 h-10 text-emerald-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                          </svg>
                          <h4 className="text-xs font-extrabold text-slate-900 mb-1">Proteksi Berhasil Dicabut</h4>
                          <p className="text-[10px] text-slate-400 mb-4 font-medium px-4">File baru di bawah ini bisa dibuka langsung tanpa sandi enkripsi lagi bray.</p>
                          <a 
                            href={unlockedPdfUrl} 
                            download={unlockedPdfName}
                            className="w-full bg-emerald-600 text-white font-bold text-xs py-2.5 px-4 rounded-xl hover:bg-emerald-700 transition shadow-md shadow-emerald-600/10 uppercase tracking-wider flex items-center justify-center gap-1.5"
                          >
                            <Download size={13} /> Unduh Bebas Password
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

        {/* TAB: RIWAYAT AKTIVITAS */}
        {activeTab === 'history' && (
          <div className="max-w-3xl mx-auto mt-4 bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Log Aktivitas Lokal</h2>
                <p className="text-[11px] text-slate-400 font-medium">Aktivitas disimpan aman di browser lokal komputer kamu bray.</p>
              </div>
              {historyList.length > 0 && (
                <button 
                  onClick={clearAllHistory}
                  className="text-red-500 hover:text-red-600 text-[10px] font-extrabold uppercase tracking-wider bg-red-50 hover:bg-red-100/70 border border-red-100/60 px-3 py-1.5 rounded-lg transition flex items-center gap-1"
                >
                  <Trash size={12} /> Hapus Semua
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Clock className="mx-auto mb-2 opacity-50" size={32} />
                <p className="text-xs font-bold">Belum ada riwayat proses bray.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-2">
                {historyList.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-center justify-between group animate-fadeIn">
                    <div className="flex items-center gap-3 truncate max-w-xl">
                      <div className="text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200/60 flex-shrink-0 uppercase w-28 text-center truncate">
                        {item.type}
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-800 truncate" title={item.fileName}>{item.fileName}</p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                          {item.timestamp} {item.finalSize && <span>• Ukuran akhir: <strong className="text-slate-600">{item.finalSize}</strong> (Awal: {item.originalSize})</span>}
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => deleteHistoryItem(item.id)}
                      className="text-slate-300 hover:text-red-500 p-1.5 rounded-lg hover:bg-slate-50 opacity-0 group-hover:opacity-100 transition flex-shrink-0"
                      title="Hapus log"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}