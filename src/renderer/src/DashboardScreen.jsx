import React, { useEffect, useState } from 'react';

function DashboardScreen() {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState(null);
  const [markedFiles, setMarkedFiles] = useState(new Set());

  const loadData = async () => {
    setLoading(true);
    try {
      if (window.electron) {
        const data = await window.electron.ipcRenderer.invoke('get-duplicates');
        setGroups(data || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const toggleMarkFile = async (fileId, accessLevel) => {
    if (accessLevel === 'reference') return;

    setMarkedFiles(prev => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const handleConfirmDelete = async () => {
    if (markedFiles.size === 0) return;
    if (!window.electron) return;

    await window.electron.ipcRenderer.invoke('mark-for-deletion', Array.from(markedFiles));
    const res = await window.electron.ipcRenderer.invoke('confirm-batch-delete');
    if (res.success) {
      setMarkedFiles(new Set());
      loadData();
    } else {
      alert("Error during delete: " + res.error);
    }
  };

  const handleUndo = async () => {
    if (!window.electron) return;
    const res = await window.electron.ipcRenderer.invoke('undo-last');
    if (res.success) {
       loadData();
    } else {
       alert("Nothing to undo or undo failed.");
    }
  };

  const handleSmartSelect = () => {
    const newMarked = new Set(markedFiles);
    groups.forEach(group => {
      if (group.files.length < 2) return;
      const sorted = [...group.files].sort((a, b) => b.size - a.size);
      const hasReference = sorted.some(f => f.access_level === 'reference');

      if (hasReference) {
         sorted.forEach(f => {
            if (f.access_level !== 'reference') newMarked.add(f.id);
         });
      } else {
         for (let i = 1; i < sorted.length; i++) {
            newMarked.add(sorted[i].id);
         }
      }
    });
    setMarkedFiles(newMarked);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
       handleSmartSelect(); // or literally select everything that is not reference
    } else {
       setMarkedFiles(new Set());
    }
  };

  if (loading) {
    return (
      <main className="flex-1 overflow-y-auto custom-scrollbar p-container-padding flex items-center justify-center">
        <div className="text-on-surface-variant flex flex-col items-center">
           <span className="material-symbols-outlined animate-spin text-4xl mb-4">sync</span>
           <span>Loading duplicate groups...</span>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex-1 overflow-y-auto p-container-padding">
        <div className="bg-error-container text-on-error p-4 rounded-xl border border-error">
          Error: {error}
        </div>
      </main>
    );
  }

  // Flatten the groups for the UI where we show each duplicate against its "keep" reference
  const duplicatePairs = [];
  groups.forEach(g => {
    const sorted = [...g.files].sort((a, b) => b.size - a.size);
    // Find the one to "Keep" (reference or largest)
    const keepFile = sorted.find(f => f.access_level === 'reference') || sorted[0];
    const duplicates = sorted.filter(f => f.id !== keepFile.id);
    
    duplicates.forEach(dup => {
      duplicatePairs.push({
        groupId: g.group_id,
        keep: keepFile,
        duplicate: dup
      });
    });
  });

  return (
    <main className="flex-1 overflow-y-auto custom-scrollbar p-container-padding flex flex-col gap-4">
      
      {/* Toolbar */}
      <div className="flex items-center justify-between bg-surface-container border border-outline-variant rounded-xl p-4 shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="font-headline-md text-headline-md text-on-surface m-0">
            {groups.length} Duplicate Groups Found
          </h1>
          <div className="h-6 w-[1px] bg-outline-variant"></div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface font-label-sm text-label-sm hover:bg-surface-bright transition-colors">
              <input id="selectAll" type="checkbox" onChange={handleSelectAll} checked={markedFiles.size > 0 && duplicatePairs.length > 0} />
              <label className="cursor-pointer" htmlFor="selectAll">Select All</label>
            </button>
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant text-on-surface font-label-sm text-label-sm hover:bg-surface-bright transition-colors" onClick={handleSmartSelect}>
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              Smart Select
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-outline-variant text-on-surface font-title-sm text-title-sm hover:bg-surface-bright transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
             onClick={handleUndo}
          >
            <span className="material-symbols-outlined text-[18px]">undo</span>
            Undo
          </button>
          <button 
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-error-container text-on-error font-title-sm text-title-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleConfirmDelete}
            disabled={markedFiles.size === 0}
          >
            <span className="material-symbols-outlined text-[18px]">delete_forever</span>
            Delete Selected ({markedFiles.size})
          </button>
        </div>
      </div>

      {/* Results Data Table */}
      <div className="bg-surface-container border border-outline-variant rounded-xl flex-1 flex flex-col overflow-hidden">
        
        {/* Table Header */}
        <div className="grid grid-cols-[48px_140px_1fr_1fr_120px] gap-4 p-4 border-b border-outline-variant bg-surface-container-high font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider sticky top-0 z-10">
          <div className="flex items-center justify-center"></div>
          <div>Preview</div>
          <div>Source Path (Keep)</div>
          <div>Reference Path (Duplicate)</div>
          <div className="text-right">Actions</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          {duplicatePairs.length === 0 && (
             <div className="p-8 text-center text-on-surface-variant">No duplicates left to review.</div>
          )}
          {duplicatePairs.map((pair, idx) => {
             const isMarked = markedFiles.has(pair.duplicate.id);
             
             return (
              <div key={`${pair.groupId}-${pair.duplicate.id}`} className="border-b border-outline-variant last:border-0 hover:bg-surface-container-high transition-colors group">
                <div className={`grid grid-cols-[48px_140px_1fr_1fr_120px] gap-4 p-4 items-center ${isMarked ? 'bg-surface-container-low/50' : ''}`}>
                  <div className="flex items-center justify-center">
                    <input 
                      type="checkbox" 
                      checked={isMarked}
                      onChange={() => toggleMarkFile(pair.duplicate.id, pair.duplicate.access_level)}
                    />
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <div 
                      className="w-24 h-16 rounded-lg bg-surface-bright border border-outline-variant overflow-hidden flex items-center justify-center relative group/img cursor-pointer"
                      onClick={() => {
                          if (window.electron) { 
                             window.electron.ipcRenderer.invoke('open-file', pair.duplicate.path);
                          }
                      }}
                    >
                      {pair.duplicate.path.match(/\.(jpe?g|png|webp|gif)$/i) ? (
                        <img 
                          loading="lazy"
                          src={`file:///${pair.duplicate.path.replace(/\\/g, '/').replace(/#/g, '%23').replace(/\?/g, '%3F')}`} 
                          alt="preview" 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <span className="material-symbols-outlined text-on-surface-variant">insert_drive_file</span>
                      )}
                      
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="material-symbols-outlined text-white">open_in_new</span>
                      </div>
                    </div>
                    <span 
                      className="font-code-terminal text-code-terminal text-on-surface-variant truncate w-24" 
                      title={pair.duplicate.path.split(/\\|\//).pop()}
                    >
                      {pair.duplicate.path.split(/\\|\//).pop()}
                    </span>
                  </div>
                  
                  <div className="flex items-center">
                    <span className="font-code-terminal text-code-terminal text-on-surface break-all bg-surface-container-low px-2 py-1 rounded border border-outline-variant/50">
                      {pair.keep.path}
                    </span>
                  </div>
                  
                  <div className="flex items-center">
                    <span className={`font-code-terminal text-code-terminal break-all bg-surface-container-low px-2 py-1 rounded border border-outline-variant/50 ${isMarked ? 'text-error line-through decoration-error/50' : 'text-on-surface'}`}>
                      {pair.duplicate.path}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-end gap-1 opacity-100 transition-opacity">
                    <button className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors" title="Open folder location" onClick={() => {
                        if (window.electron) { 
                           window.electron.ipcRenderer.invoke('open-folder', pair.duplicate.path);
                        }
                    }}>
                      <span className="material-symbols-outlined text-[20px]">folder_open</span>
                    </button>
                    <button className="p-1.5 rounded-md text-error hover:bg-error-container/20 transition-colors" title="Delete Now" onClick={() => {
                        setMarkedFiles(new Set([pair.duplicate.id]));
                        handleConfirmDelete();
                    }}>
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default DashboardScreen;
