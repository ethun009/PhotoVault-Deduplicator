import React, { useState } from 'react';

function SetupScreen({ onScanStarted }) {
  const [sourcePaths, setSourcePaths] = useState([]);
  const [referencePaths, setReferencePaths] = useState([]);
  
  const [scanModes, setScanModes] = useState({
    basic: true,
    crypto: false
  });

  const [isScanning, setIsScanning] = useState(false);

  const handleSelectFolder = async (type) => {
    if (window.electron) {
      const path = await window.electron.ipcRenderer.invoke('select-folder');
      if (path) {
        if (type === 'source') {
           if (!sourcePaths.includes(path)) setSourcePaths([...sourcePaths, path]);
        } else {
           if (!referencePaths.includes(path)) setReferencePaths([...referencePaths, path]);
        }
      }
    }
  };

  const removePath = (type, pathToRemove) => {
    if (type === 'source') {
       setSourcePaths(sourcePaths.filter(p => p !== pathToRemove));
    } else {
       setReferencePaths(referencePaths.filter(p => p !== pathToRemove));
    }
  };

  const toggleMode = (modeId) => {
    setScanModes(prev => ({
       ...prev,
       [modeId]: !prev[modeId]
    }));
  };

  const handleStartScan = async () => {
    if (sourcePaths.length === 0) return alert('At least one source path is required');
    if (!scanModes.basic && !scanModes.crypto) {
       return alert('At least one scan algorithm must be selected');
    }

    setIsScanning(true);
    
    // Jump straight to the scan screen, passing control first so UI updates immediately
    onScanStarted(); 

    if (window.electron) {
      const folders = [
         ...sourcePaths.map(p => ({ path: p, role: 'source' })),
         ...referencePaths.map(p => ({ path: p, role: 'reference' }))
      ];

      // We start it asynchronously so we don't block the UI while backend sets up
      window.electron.ipcRenderer.invoke('start-scan', { folders, scanModes }).catch(err => {
         console.error("Start scan error", err);
      });
    }
  };

  const ScanModeCard = ({ id, icon, title, desc }) => {
    const isSelected = scanModes[id];
    return (
      <div 
        className={`mode-card bg-surface-container rounded-lg p-5 flex flex-col gap-3 ${isSelected ? 'selected' : ''}`}
        onClick={() => toggleMode(id)}
      >
        <span className="material-symbols-outlined text-primary text-xl flex items-center justify-between">
           {icon}
           {isSelected && <span className="material-symbols-outlined text-[16px]">check_circle</span>}
        </span>
        <h4 className="font-title-sm text-title-sm text-on-surface">{title}</h4>
        <p className="font-label-sm text-label-sm text-on-surface-variant flex-1">{desc}</p>
      </div>
    );
  };

  const SelectedPathsList = ({ paths, type }) => {
    if (paths.length === 0) return null;
    return (
       <div className="flex flex-col gap-2 mt-4">
          {paths.map(p => (
             <div key={p} className="flex items-center justify-between bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant">
                <span className="font-code-terminal text-code-terminal text-on-surface truncate pr-4">{p}</span>
                <button 
                  onClick={(e) => { e.stopPropagation(); removePath(type, p); }}
                  className="text-on-surface-variant hover:text-error transition-colors p-1"
                >
                   <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
             </div>
          ))}
       </div>
    );
  };

  return (
    <main className="flex-1 overflow-y-auto p-container-padding bg-surface custom-scrollbar">
      <div className="max-w-6xl mx-auto space-y-8 pb-10">
        {/* Page Title */}
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface mb-2">New Deduplication Scan</h2>
          <p className="text-on-surface-variant font-body-md">Configure your sources and matching algorithms.</p>
        </div>

        {/* Folder Selection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Source Folder Container */}
          <div>
            <div 
              className="dashed-dropzone rounded-xl bg-surface-container h-48 flex flex-col items-center justify-center gap-3 p-6 group"
              onClick={() => handleSelectFolder('source')}
            >
              <div className="w-12 h-12 rounded-full bg-surface-bright flex items-center justify-center group-hover:bg-primary-container group-hover:text-on-primary-container transition-colors duration-200">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-on-primary-container">
                  folder_open
                </span>
              </div>
              <div className="text-center">
                <h3 className="font-title-sm text-title-sm text-on-surface mb-1">Add Source Folder (Deletable)</h3>
                <p className="font-label-sm text-label-sm text-on-surface-variant break-all">Drag & drop or click to browse targets.</p>
              </div>
            </div>
            <SelectedPathsList paths={sourcePaths} type="source" />
          </div>

          {/* Reference Folder Container */}
          <div>
            <div 
              className="dashed-dropzone rounded-xl bg-surface-container h-48 flex flex-col items-center justify-center gap-3 p-6 group"
              onClick={() => handleSelectFolder('reference')}
            >
              <div className="w-12 h-12 rounded-full bg-surface-bright flex items-center justify-center group-hover:bg-tertiary-container group-hover:text-on-tertiary-container transition-colors duration-200">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-on-tertiary-container">
                  create_new_folder
                </span>
              </div>
              <div className="text-center">
                <h3 className="font-title-sm text-title-sm text-on-surface mb-1">Add Reference Folder (Protected)</h3>
                <p className="font-label-sm text-label-sm text-on-surface-variant break-all">Files here are never deleted. Used for comparison.</p>
              </div>
            </div>
            <SelectedPathsList paths={referencePaths} type="reference" />
          </div>
        </div>

        {/* Scan Modes */}
        <div>
          <h3 className="font-title-sm text-title-sm text-on-surface mb-4">Scan Algorithm</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ScanModeCard id="basic" icon="speed" title="Basic" desc="Fastest. Compares file size and name only." />
            <ScanModeCard id="crypto" icon="fingerprint" title="Cryptographic" desc="Exact duplicates. Uses SHA-256 hashing." />
          </div>
        </div>

        {/* Action Area */}
        <div className="pt-8 flex justify-end border-t border-outline-variant mt-8">
          <button 
            className="bg-primary-container text-on-primary-container font-title-sm text-title-sm px-8 py-3 rounded-lg hover:bg-primary transition-colors duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleStartScan}
            disabled={isScanning || sourcePaths.length === 0}
          >
            {isScanning ? (
              <span className="material-symbols-outlined animate-spin text-lg">sync</span>
            ) : (
              <span className="material-symbols-outlined text-lg">play_arrow</span>
            )}
            {isScanning ? 'Setting up Scan...' : 'Start Scan'}
          </button>
        </div>
      </div>
    </main>
  );
}

export default SetupScreen;
