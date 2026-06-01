import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.electron;

const OrganizeScreen = ({ setActiveTab }) => {
  const [sourcePaths, setSourcePaths] = useState([]);
  const [destPath, setDestPath] = useState(null);
  
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  
  const [totalFiles, setTotalFiles] = useState(0);
  const [filesProcessed, setFilesProcessed] = useState(0);
  const [logs, setLogs] = useState([]);
  const [currentItem, setCurrentItem] = useState('');
  
  // Organization granularity
  const [structureMode, setStructureMode] = useState('year-month-date'); // year | year-month | year-month-date

  useEffect(() => {
    const handleLog = (data) => {
      setLogs((prev) => {
        const newLogs = [...prev, `[${new Date().toISOString().substring(11, 23)}] ${data.message}`];
        return newLogs.length > 500 ? newLogs.slice(newLogs.length - 500) : newLogs;
      });
    };

    const handleProgress = (progress) => {
      if (progress.totalFiles) setTotalFiles(progress.totalFiles);
      if (progress.filesProcessed !== undefined) {
         setFilesProcessed(progress.filesProcessed);
      }
      if (progress.currentPath) {
         setCurrentItem(progress.currentPath);
      }
    };

    const handleComplete = (result) => {
      setIsOrganizing(false);
      setIsComplete(true);
      setCurrentItem('Done');
    };

    ipcRenderer.on('organize-log', handleLog);
    ipcRenderer.on('organize-progress', handleProgress);
    ipcRenderer.on('organize-complete', handleComplete);

    return () => {
      ipcRenderer.removeAllListeners('organize-log');
      ipcRenderer.removeAllListeners('organize-progress');
      ipcRenderer.removeAllListeners('organize-complete');
    };
  }, []);

  const handleSelectSource = async () => {
    const path = await ipcRenderer.invoke('select-folder', { title: 'Select Folder to Organize' });
    if (path) {
      if (!sourcePaths.includes(path)) {
        setSourcePaths([...sourcePaths, path]);
      }
    }
  };

  const handleSelectDest = async () => {
    const path = await ipcRenderer.invoke('select-folder', { title: 'Select Destination Folder' });
    if (path) {
      setDestPath(path);
    }
  };

  const removeSource = (pathToRemove) => {
    setSourcePaths(sourcePaths.filter(p => p !== pathToRemove));
  };

  const handleStart = async () => {
    if (sourcePaths.length === 0) return alert('At least one source folder is required.');
    if (!destPath) return alert('Destination folder is required.');
    
    setIsOrganizing(true);
    setIsComplete(false);
    setLogs([]);
    setTotalFiles(0);
    setFilesProcessed(0);

    const result = await ipcRenderer.invoke('start-organize', {
      sources: sourcePaths,
      destination: destPath,
      structureMode: structureMode
    });
    
    if (result && !result.success) {
       alert('Organize failed: ' + result.error);
       setIsOrganizing(false);
    }
  };

  let realPercent = 0;
  if (isComplete) realPercent = 100;
  else if (totalFiles > 0) {
      realPercent = Math.max(1, Math.min((filesProcessed / totalFiles) * 100, 100));
  }

  return (
    <main className="flex-1 overflow-y-auto w-full max-w-[1600px] mx-auto px-gutter py-8 flex flex-col gap-8 bg-surface">
      <div className="flex flex-col gap-2 relative z-10 w-full max-w-full min-w-0">
        <h1 className="font-display-sm text-display-sm font-bold text-on-surface tracking-tight leading-tight">
          {isOrganizing || isComplete ? 'Organizing Media Library' : 'Configure Organization Task'}
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl leading-relaxed">
          Read internal metadata from photos and videos to reconstruct a perfect timeline folder structure. Fallbacks apply automatically for missing EXIF data.
        </p>
      </div>

      {(!isOrganizing && !isComplete) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 shrink-0">
          
          <div className="xl:col-span-8 flex flex-col gap-6">
            {/* Sources */}
             <div className="bg-surface-container border border-outline-variant rounded-xl p-6 shadow-sm">
                <h3 className="font-title-sm text-title-sm text-on-surface mb-2">Sources (Untidy Media)</h3>
                <p className="font-body-md text-body-md text-on-surface-variant mb-4">Folders containing files that need to be organized.</p>
                <div className="flex flex-col gap-3">
                  {sourcePaths.map((path, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-surface rounded-lg border border-outline-variant">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span className="material-symbols-outlined text-primary shrink-0 opacity-80" style={{fontVariationSettings: "'FILL' 1"}}>folder</span>
                        <span className="font-body-md text-body-md text-on-surface truncate">{path}</span>
                      </div>
                      <button onClick={() => removeSource(path)} className="shrink-0 ml-4 p-1.5 hover:bg-error-container text-error rounded-md transition-colors">
                         <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  ))}
                  
                  <button onClick={handleSelectSource} className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-bright hover:text-primary transition-all duration-200 mt-2">
                    <span className="material-symbols-outlined">add</span>
                    <span className="font-label-lg text-label-lg font-medium">Add Source Folder</span>
                  </button>
                </div>
             </div>

             {/* Destination */}
             <div className="bg-surface-container border border-outline-variant rounded-xl p-6 shadow-sm">
                <h3 className="font-title-sm text-title-sm text-on-surface mb-2">Destination Area</h3>
                <p className="font-body-md text-body-md text-on-surface-variant mb-4">The root folder where the structured chronological folders will be created.</p>
                <div className="flex flex-col gap-3">
                  {destPath ? (
                    <div className="flex items-center justify-between p-3 bg-surface rounded-lg border border-outline-variant">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span className="material-symbols-outlined text-tertiary shrink-0 opacity-80" style={{fontVariationSettings: "'FILL' 1"}}>topic</span>
                        <span className="font-body-md text-body-md text-on-surface truncate">{destPath}</span>
                      </div>
                      <button onClick={() => setDestPath(null)} className="shrink-0 ml-4 p-1.5 hover:bg-error-container text-error rounded-md transition-colors">
                         <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  ) : (
                    <button onClick={handleSelectDest} className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-outline-variant rounded-xl text-on-surface-variant hover:bg-surface-bright hover:text-tertiary transition-all duration-200 mt-2">
                      <span className="material-symbols-outlined">add</span>
                      <span className="font-label-lg text-label-lg font-medium">Select Output Directory</span>
                    </button>
                  )}
                </div>
             </div>
          </div>

          <div className="xl:col-span-4 flex flex-col gap-6">
             <div className="bg-surface-container-highest rounded-xl p-6 border border-outline-variant shadow-sm flex flex-col gap-6">
                <div>
                   <h3 className="font-title-lg text-title-lg text-on-surface mb-2">Execute Sort Logics</h3>
                   <p className="font-body-md text-body-md text-on-surface-variant">The intelligent organizer will parse metadata embeddings (EXIF) and copy files to the destination. Originals are gracefully deleted only if successful.</p>
                </div>
                
                <div className="bg-surface-container-low p-4 rounded-lg border border-outline flex flex-col gap-4">
                   <div className="flex flex-col gap-2">
                       <span className="text-sm font-semibold text-on-surface">Target Architecture Level</span>
                       <select 
                          value={structureMode} 
                          onChange={(e) => setStructureMode(e.target.value)}
                          className="bg-surface-container border border-outline-variant text-on-surface text-sm rounded-lg px-3 py-2 outline-none focus:border-primary w-full"
                       >
                          <option value="year">Year Only (e.g. 2024 / Images)</option>
                          <option value="year-month">Year & Month (e.g. 2024 / February / Images)</option>
                          <option value="year-month-date">Full Detail (e.g. 2024 / February / 14 / Images)</option>
                       </select>
                   </div>
                   
                   <div className="text-code-terminal font-code text-on-surface-variant text-xs flex flex-col gap-1 opacity-80 mt-2">
                       <p>📂 Destination</p>
                       <p className="pl-4">📂 2022</p>
                       {(structureMode === 'year-month' || structureMode === 'year-month-date') && <p className="pl-8">📂 February</p>}
                       {structureMode === 'year-month-date' && <p className="pl-12">📂 14</p>}
                       
                       <p className={structureMode === 'year' ? "pl-8" : (structureMode === 'year-month' ? "pl-12" : "pl-16")}>📂 Images</p>
                       <p className={structureMode === 'year' ? "pl-12" : (structureMode === 'year-month' ? "pl-16" : "pl-20")}>📄 IMG_2022.jpg</p>
                   </div>
                </div>

                <button 
                  onClick={handleStart}
                  disabled={sourcePaths.length === 0 || !destPath}
                  className="mt-2 w-full py-3.5 rounded-full flex items-center justify-center gap-2 shadow-sm font-label-lg font-bold text-label-lg transition-all duration-300 active:scale-[0.98]
                  bg-primary text-on-primary hover:bg-[#a6adff] hover:shadow transition-colors disabled:opacity-50 disabled:pointer-events-none"
                >
                  <span className="material-symbols-outlined" style={{fontSize: '20px'}}>move_group</span>
                  Start Media Organization
                </button>
             </div>
          </div>

        </div>
      )}

      {(isOrganizing || isComplete) && (
        <div className="grid grid-cols-12 gap-6 shrink-0 w-full min-w-0">
            <div className="col-span-12 lg:col-span-8 bg-surface-container border border-outline-variant rounded-xl p-6 flex flex-col gap-4 shadow-sm relative overflow-hidden min-w-0">
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary-container rounded-full opacity-5 blur-3xl pointer-events-none"></div>
                
                <div className="flex justify-between items-end mb-2 relative z-10">
                    <div className="flex flex-col gap-1">
                        <span className="font-headline-md text-headline-md text-on-surface">
                           {isComplete ? '100% Complete' : (totalFiles > 0 ? `${Math.floor(realPercent)}% Complete` : 'Discovering library...')}
                        </span>
                    </div>
                </div>

                <div className="w-full h-4 bg-surface-container-highest rounded-full overflow-hidden relative z-10 border border-outline-variant">
                    <div className="h-full bg-primary rounded-full relative overflow-hidden transition-all duration-300"
                         style={{ 
                           boxShadow: '0 0 10px rgba(195, 192, 255, 0.3)', 
                           width: isComplete ? '100%' : `${realPercent}%`,
                         }}>
                         <div className="absolute inset-0 w-[200%] h-full animate-[shimmer_2s_infinite] pointer-events-none" 
                              style={{
                                backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)'
                              }}>
                         </div>
                    </div>
                </div>

                <div className="mt-4 p-3 bg-surface-container-low rounded-lg border border-outline-variant relative z-10 w-full max-w-full min-w-0 overflow-hidden box-border">
                    <div className="flex items-center justify-between mb-1">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                           {isComplete ? 'Done' : 'Processing...'}
                        </span>
                        {!isComplete && <span className="material-symbols-outlined text-primary text-sm animate-spin" style={{fontSize: '16px'}}>sync</span>}
                    </div>
                    
                    <div className="grid grid-cols-[16px_1fr] items-center gap-2 w-full max-w-full min-w-0 box-border overflow-hidden">
                        <span className="material-symbols-outlined text-on-surface-variant flex-shrink-0" style={{fontSize: '14px'}}>
                           {isComplete ? 'check_circle' : 'import_export'}
                        </span>
                        <span className="font-code-terminal text-code-terminal text-on-surface truncate whitespace-nowrap min-w-0 max-w-full block" title={currentItem}>
                           {currentItem || 'Awaiting target...'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
                <div className="bg-surface-container border border-outline-variant rounded-xl p-5 shadow-sm flex items-center justify-between overflow-hidden relative min-w-0">
                    <div className="flex flex-col relative z-10">
                        <span className="font-label-sm text-label-sm font-semibold text-primary tracking-wider uppercase mb-1">Files Processed</span>
                        <span className="font-display-sm text-display-sm font-bold text-on-surface leading-none">{totalFiles > 0 ? filesProcessed : '--'}</span>
                    </div>
                </div>
                <div className="bg-surface-container border border-outline-variant rounded-xl p-5 shadow-sm flex items-center justify-between overflow-hidden relative min-w-0">
                    <div className="flex flex-col relative z-10">
                        <span className="font-label-sm text-label-sm font-semibold text-tertiary tracking-wider uppercase mb-1">Total Discovered</span>
                        <span className="font-display-sm text-display-sm font-bold text-on-surface leading-none">{totalFiles > 0 ? totalFiles : '--'}</span>
                    </div>
                </div>
                {isComplete && (
                  <button onClick={() => {setIsComplete(false); setLogs([]); setTotalFiles(0); setFilesProcessed(0);}} className="mt-auto py-3 bg-surface-container-highest hover:bg-surface-bright border border-outline rounded-xl font-label-lg text-on-surface transition-colors">
                     Organize More Run
                  </button>
                )}
            </div>
            
            <div className="col-span-12 flex-1 min-h-[300px] bg-surface-container-lowest border border-outline-variant rounded-xl flex flex-col overflow-hidden shadow-inner mt-2 shrink-0">
                <div className="w-full bg-surface-container sticky top-0 border-b border-outline-variant px-4 py-2 flex items-center justify-between shrink-0 z-10">
                    <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-on-surface-variant" style={{fontSize: '18px'}}>terminal</span>
                        <span className="font-label-sm text-label-sm font-bold text-on-surface-variant uppercase tracking-wider">Operation Log</span>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 flex flex-col font-code-terminal text-code-terminal text-on-surface bg-[#111116] w-full min-w-0">
                    {logs.map((log, i) => (
                        <div key={i} className="mb-0.5 w-full flex overflow-hidden shrink-0">
                          <span className="text-on-surface opacity-90 truncate shrink-0 w-full block min-w-0">{log}</span>
                        </div>
                    ))}
                    {!isComplete && (
                       <div className="flex gap-3 bg-surface-container-high px-2 py-1 rounded border-l-2 border-primary mt-1 w-full overflow-hidden shrink-0">
                           <span className="text-outline shrink-0 w-24">{new Date().toISOString().substring(11, 23)}</span>
                           <span className="text-primary shrink-0 font-semibold w-16">[LIVE]</span>
                           <span className="text-on-surface flex-1 min-w-0 truncate" title={currentItem}>{currentItem}</span>
                       </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </main>
  );
};

export default OrganizeScreen;
