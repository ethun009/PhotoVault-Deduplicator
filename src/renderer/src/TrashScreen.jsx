import React, { useState, useEffect } from 'react';

function TrashScreen() {
  const [loading, setLoading] = useState(true);
  const [trashed, setTrashed] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());

  const loadData = async () => {
     setLoading(true);
     if (window.electron) {
        const data = await window.electron.ipcRenderer.invoke('get-trash-log');
        setTrashed(data || []);
     }
     setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleUndoEntry = async (id) => {
    if (window.electron) {
       await window.electron.ipcRenderer.invoke('undo-specific', id);
       loadData();
    }
  };

  const handleRestoreAll = async () => {
    if (window.electron) {
      for (const item of trashed) {
        await window.electron.ipcRenderer.invoke('undo-specific', item.id);
      }
      setSelectedIds(new Set());
      loadData();
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setInstalledMap();
  };

  const handleEmptyTrash = async () => {
    if (!window.electron) return;
    
    if (selectedIds.size === 0) {
      if (window.confirm('Permanently delete all items in trash? This cannot be undone.')) {
        await window.electron.ipcRenderer.invoke('empty-trash');
        setSelectedIds(new Set());
        loadData();
      }
    } else {
      if (window.confirm(`Permanently delete the ${selectedIds.size} selected items?`)) {
        await window.electron.ipcRenderer.invoke('delete-trash-items', Array.from(selectedIds));
        setSelectedIds(new Set());
        loadData();
      }
    }
  };

  const toggleSelect = (id) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const filteredTrashed = trashed.filter(item => 
    item.original_path.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="flex-1 overflow-y-auto p-container-padding bg-surface custom-scrollbar flex flex-col">
      {/* Context Toolbar */}
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
            <h2 className="font-display-lg text-display-lg text-on-surface mb-1">Trash</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Review and restore deleted duplicates before permanent removal.
            </p>
        </div>
        <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative group">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] group-focus-within:text-primary transition-colors">
                  search
                </span>
                <input
                    className="bg-surface-container-low border border-outline-variant rounded-lg pl-9 pr-4 py-2.5 text-on-surface font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary w-64 placeholder:text-on-surface-variant transition-all shadow-inner"
                    placeholder="Search filenames..." 
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>
            <button
                className="border border-outline-variant text-on-surface font-title-sm text-title-sm px-4 py-2.5 rounded-lg hover:bg-surface-bright transition-colors flex items-center gap-2 active:scale-[0.98]"
                onClick={handleRestoreAll}
            >
                <span className="material-symbols-outlined text-[18px]">restore</span>
                Restore All
            </button>
            <button
                onClick={handleEmptyTrash}
                className="bg-error-container text-on-error-container font-title-sm text-title-sm px-4 py-2.5 rounded-lg hover:bg-error hover:text-on-error transition-colors flex items-center gap-2 shadow-sm shadow-black/20 active:scale-[0.98]"
            >
                <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                {selectedIds.size > 0 ? `Delete Selected (${selectedIds.size})` : 'Empty Trash'}
            </button>
        </div>
      </div>

      {/* High-Density Data Table */}
      <div className="bg-surface-container border border-outline-variant rounded-xl flex flex-col shadow-sm relative overflow-hidden flex-1">
          <div className="overflow-x-auto flex-1">
              <table className="w-full min-w-[800px] table-fixed text-left border-collapse whitespace-nowrap">
                  <thead className="bg-surface-container-low border-b border-outline-variant sticky top-0 z-10">
                      <tr>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider w-12 text-center">
                              <input 
                                className="cursor-pointer" 
                                type="checkbox" 
                                checked={filteredTrashed.length > 0 && selectedIds.size === filteredTrashed.length}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedIds(new Set(filteredTrashed.map(t => t.id)));
                                  else setSelectedIds(new Set());
                                }}
                              />
                          </th>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider">Thumbnail</th>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider">File Name</th>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider">Original Location</th>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider">Deleted Date</th>
                          <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant tracking-wider text-right">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="font-body-md text-body-md text-on-surface divide-y divide-outline-variant">
                      {loading ? (
                         <tr><td colSpan="6" className="p-8 text-center text-on-surface-variant">Loading...</td></tr>
                      ) : filteredTrashed.length === 0 ? (
                         <tr><td colSpan="6" className="p-8 text-center text-on-surface-variant">Trash is empty.</td></tr>
                      ) : (
                        filteredTrashed.map(log => (
                          <tr key={log.id} className="hover:bg-surface-bright transition-colors group">
                              <td className="py-2.5 px-4 text-center">
                                  <input 
                                    className="cursor-pointer" 
                                    type="checkbox" 
                                    checked={selectedIds.has(log.id)}
                                    onChange={() => toggleSelect(log.id)}
                                  />
                              </td>
                              <td className="py-2.5 px-4">
                                  <div 
                                    className="w-12 h-10 rounded border border-outline-variant overflow-hidden bg-surface-container-low flex items-center justify-center relative group/img cursor-pointer"
                                    onClick={() => {
                                        if (window.electron) { 
                                           window.electron.ipcRenderer.invoke('open-file', log.trash_path);
                                        }
                                    }}
                                  >
                                      {log.original_path.match(/\.(jpe?g|png|webp|gif)$/i) ? (
                                        <img loading="lazy" className="w-full h-full object-cover" src={`file:///${log.trash_path.replace(/\\/g, '/').replace(/#/g, '%23').replace(/\?/g, '%3F')}`} alt={log.original_path.split(/\\|\//).pop()} />
                                      ) : (
                                        <span className="material-symbols-outlined text-on-surface-variant">image_not_supported</span>
                                      )}
                                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                                         <span className="material-symbols-outlined text-white" style={{fontSize: '16px'}}>open_in_new</span>
                                      </div>
                                  </div>
                              </td>
                              <td className="py-2.5 px-4 font-title-sm text-title-sm truncate" title={log.original_path.split(/\\|\//).pop()}>
                                {log.original_path.split(/\\|\//).pop()}
                              </td>
                              <td className="py-2.5 px-4 text-on-surface-variant font-code-terminal text-code-terminal truncate" title={log.original_path}>
                                  {log.original_path}
                              </td>
                              <td className="py-2.5 px-4 text-on-surface-variant">{log.timestamp}</td>
                              <td className="py-2.5 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                      <button
                                          className="text-on-surface-variant hover:text-primary p-1.5 rounded-lg hover:bg-surface-container-high transition-colors"
                                          title="Restore"
                                          onClick={() => handleUndoEntry(log.id)}
                                      >
                                          <span className="material-symbols-outlined text-[20px]">restore_from_trash</span>
                                      </button>
                                  </div>
                              </td>
                          </tr>
                        ))
                      )}
                  </tbody>
              </table>
          </div>
          {/* Table Footer / Pagination Area */}
          <div className="bg-surface-container border-t border-outline-variant p-4 flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant shrink-0">
              <div>{filteredTrashed.length} items in trash</div>
              <div className="flex items-center gap-4">
                  <span>Rows per page: 100</span>
                  <div className="flex items-center gap-2">
                      <span>1-{filteredTrashed.length} of {filteredTrashed.length}</span>
                      <div className="flex gap-1 ml-2">
                          <button className="p-1 rounded hover:bg-surface-bright disabled:opacity-50" disabled>
                            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                          </button>
                          <button className="p-1 rounded hover:bg-surface-bright disabled:opacity-50" disabled>
                            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      </div>
    </main>
  );
}

export default TrashScreen;
