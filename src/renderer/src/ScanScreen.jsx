import React, { useState, useEffect, useRef } from 'react';

function ScanScreen({ setActiveTab }) {
  const [logs, setLogs] = useState([]);
  const [filesScanned, setFilesScanned] = useState(0);
  const [filesProcessed, setFilesProcessed] = useState(0);
  const [duplicateGroups, setDuplicateGroups] = useState(0);
  const [currentItem, setCurrentItem] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [totalFiles, setTotalFiles] = useState(0);
  const logEndRef = useRef(null);

  const addLog = (level, type, message) => {
     const time = new Date().toISOString().substring(11, 23);
     setLogs(prev => [...prev.slice(-500), { id: Date.now() + Math.random(), time, level, type, message }]);
  };

  useEffect(() => {
     if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
     addLog('SYS', 'text-tertiary', 'Scan screen initialized. Waiting for backend...');
     
     if (!window.electron) return;

     // Listen for console-style log lines from the main process
     const logListener = (data) => {
        addLog('SCAN', 'text-on-surface-variant', data.message);
     };

     // Listen for scan start (gives file count)
     const startListener = (data) => {
        setTotalFiles(data.totalFiles);
     };

     // Listen for file-level scan progress (indexing, hashing)
     const progressListener = (data) => {
        // Indexing phase: scanner.js sends { type: 'image'|'video'|'sidecar', filePath, totalFilesScanned, size }
        if (data.type === 'image' || data.type === 'video' || data.type === 'sidecar') {
           setFilesScanned(data.totalFilesScanned);
           setCurrentItem(data.filePath);
        }
        // Hashing phase: ipcHandlers sends { type: 'hash', path, method }
        else if (data.type === 'hash') {
           setFilesProcessed(prev => prev + 1);
           setCurrentItem(data.path);
        }
        // Grouping phase
        else if (data.type === 'grouping') {
           setCurrentItem(data.path);
           addLog('GROUP', 'text-error', data.path);
        }
     };

     // Listen for scan completion
     const completeListener = (data) => {
         setIsComplete(true);
         setDuplicateGroups(data.groupCount || 0);
         setCurrentItem('Scan complete.');
         addLog('DONE', 'text-tertiary', `✅ Scan complete. Found ${data.groupCount} duplicate groups.`);
     };

     window.electron.ipcRenderer.on('scan-log', logListener);
     window.electron.ipcRenderer.on('scan-start', startListener);
     window.electron.ipcRenderer.on('scan-progress', progressListener);
     window.electron.ipcRenderer.on('scan-complete', completeListener);
     
     return () => {
        window.electron.ipcRenderer.removeAllListeners('scan-log');
        window.electron.ipcRenderer.removeAllListeners('scan-start');
        window.electron.ipcRenderer.removeAllListeners('scan-progress');
        window.electron.ipcRenderer.removeAllListeners('scan-complete');
     };
  }, []);

  // Compute a real animation percentage if totalFiles > 0
  let realPercent = 0;
  if (isComplete) realPercent = 100;
  else if (totalFiles > 0) {
      // average progress between files scanned and hashes processed if both are active, else files scanned.
      const indexPhase = Math.min((filesScanned / totalFiles) * 100, 100);
      realPercent = Math.max(1, indexPhase); // at least 1% once started
  }

  return (
    <main className="flex-1 overflow-y-auto p-container-padding bg-surface flex flex-col gap-6 custom-scrollbar h-full">
        {/* Header Section */}
        <div className="flex items-center justify-between shrink-0">
          <div className="flex flex-col gap-2">
              <h2 className="font-display-lg text-display-lg text-primary">
                 {isComplete ? 'Scan Complete' : 'Scanning files...'}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                 {isComplete ? 'Analysis finished. You can now view the deduplication results.' : 'Analyzing for exact duplicates and similar images.'}
              </p>
          </div>
          {isComplete && (
             <button 
                onClick={() => setActiveTab('results')}
                className="bg-primary-container text-on-primary-container font-title-sm text-title-sm px-6 py-2.5 rounded-lg hover:bg-primary hover:text-on-primary transition-colors flex items-center gap-2 shadow-sm"
             >
                <span className="material-symbols-outlined text-[20px]">checklist</span>
                View Results
             </button>
          )}
        </div>

        {/* Progress Card (Bento Grid Style) */}
        <div className="grid grid-cols-12 gap-6 shrink-0">
            {/* Main Progress Area */}
            <div className="col-span-12 lg:col-span-8 bg-surface-container border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-sm relative overflow-hidden min-w-0">
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary-container rounded-full opacity-5 blur-3xl pointer-events-none"></div>
                
                <div className="flex justify-between items-end mb-2 relative z-10">
                    <div className="flex flex-col gap-1">
                        <span className="font-headline-md text-headline-md text-on-surface">
                           {isComplete ? '100% Complete' : (totalFiles > 0 ? `${Math.floor(realPercent)}% Complete` : 'Discovering files...')}
                        </span>
                    </div>
                </div>

                {/* Big Progress Bar */}
                <div className="w-full h-4 bg-surface-container-highest rounded-full overflow-hidden relative z-10 border border-outline-variant">
                    <div className="h-full bg-primary rounded-full relative overflow-hidden transition-all duration-300"
                         style={{ 
                           boxShadow: '0 0 10px rgba(195, 192, 255, 0.3)', 
                           width: isComplete ? '100%' : `${realPercent}%`,
                           animation: isComplete ? 'none' : undefined
                         }}>
                        {!isComplete && (
                           <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_2s_infinite]"></div>
                        )}
                    </div>
                </div>

                {/* Current Item Info */}
                <div className="mt-4 p-3 bg-surface-container-low rounded-lg border border-outline-variant relative z-10 w-full max-w-full min-w-0 overflow-hidden box-border">
                    <div className="flex items-center justify-between mb-1">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                           {isComplete ? 'Done' : 'Processing...'}
                        </span>
                        {!isComplete && <span className="material-symbols-outlined text-primary text-sm animate-spin" style={{fontSize: '16px'}}>sync</span>}
                    </div>
                    
                    <div className="grid grid-cols-[16px_1fr] items-center gap-2 w-full max-w-full min-w-0 box-border overflow-hidden">
                        <span className="material-symbols-outlined text-on-surface-variant flex-shrink-0" style={{fontSize: '14px'}}>
                           {isComplete ? 'check_circle' : 'image'}
                        </span>
                        <span className="font-code-terminal text-code-terminal text-on-surface truncate whitespace-nowrap min-w-0 max-w-full block" title={currentItem}>
                           {currentItem || 'Awaiting target...'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Stats Mini-Cards */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
                <div className="bg-surface-container border border-outline-variant rounded-xl p-4 flex items-center gap-4 hover:bg-surface-bright transition-colors duration-200">
                    <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-on-secondary-container" style={{fontVariationSettings: "'FILL' 1"}}>file_copy</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Files Indexed</span>
                        <span className="font-headline-md text-headline-md text-on-surface">{filesScanned.toLocaleString()}</span>
                    </div>
                </div>
                <div className="bg-surface-container border border-outline-variant rounded-xl p-4 flex items-center gap-4 hover:bg-surface-bright transition-colors duration-200">
                    <div className="w-12 h-12 rounded-full bg-tertiary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-on-tertiary-container" style={{fontVariationSettings: "'FILL' 1"}}>memory</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Hashes / Processed</span>
                        <span className="font-headline-md text-headline-md text-on-surface">{filesProcessed.toLocaleString()}</span>
                    </div>
                </div>
                <div className="bg-surface-container border border-outline-variant rounded-xl p-4 flex items-center gap-4 hover:bg-surface-bright transition-colors duration-200">
                    <div className="w-12 h-12 rounded-full bg-error-container bg-opacity-20 flex items-center justify-center shrink-0 border border-error-container">
                        <span className="material-symbols-outlined text-error" style={{fontVariationSettings: "'FILL' 1"}}>content_copy</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Duplicate Groups</span>
                        <span className="font-headline-md text-headline-md text-error">{duplicateGroups}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Terminal / Log Area */}
        <div className="flex-1 min-h-[250px] bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden shadow-inner">
            <div className="bg-surface-container-low border-b border-outline-variant px-4 py-2 flex items-center justify-between shrink-0">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                    <span className="material-symbols-outlined" style={{fontSize: '14px'}}>terminal</span>
                    Scan Activity Log
                </span>
                <button className="font-label-sm text-label-sm text-primary hover:text-primary-fixed transition-colors" onClick={() => setLogs([])}>
                    Clear
                </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto custom-scrollbar font-code-terminal text-code-terminal flex flex-col gap-0.5 min-h-0 h-full max-h-full">
                {logs.map((log) => (
                   <div key={log.id} className="flex gap-3 hover:bg-surface-container-high px-2 py-1 rounded transition-colors w-full overflow-hidden shrink-0">
                      <span className="text-outline shrink-0 select-none w-24">{log.time}</span>
                      <span className={`${log.type} shrink-0 font-semibold select-none min-w-[50px] w-20`}>[{log.level}]</span>
                      <span className="text-on-surface-variant break-all flex-1 min-w-0">{log.message}</span>
                   </div>
                ))}
                {!isComplete && logs.length > 0 && (
                   <div className="flex gap-3 bg-surface-container-high px-2 py-1 rounded border-l-2 border-primary mt-1 w-full overflow-hidden shrink-0">
                      <span className="text-outline shrink-0 w-24">{new Date().toISOString().substring(11, 23)}</span>
                      <span className="text-primary shrink-0 font-semibold min-w-[50px] w-20">[LIVE]</span>
                      <span className="text-on-surface flex-1 min-w-0 truncate" title={currentItem}>{currentItem}</span>
                      <span className="ml-auto material-symbols-outlined text-primary animate-spin shrink-0" style={{fontSize: '14px'}}>sync</span>
                   </div>
                )}
                <div ref={logEndRef} className="h-2"></div>
            </div>
        </div>
    </main>
  );
}

export default ScanScreen;
