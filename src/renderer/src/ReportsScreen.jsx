import React, { useState } from 'react';

function ReportsScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleExport = async (format) => {
     setLoading(true);
     setStatus(null);
     try {
       if (window.electron) {
          const res = await window.electron.ipcRenderer.invoke('export-report', format);
          if (res.success) {
             setStatus({ type: 'success', msg: `Successfully exported to ${res.path}` });
          } else {
             setStatus({ type: 'error', msg: `Export failed: ${res.error}` });
          }
       }
     } catch(err) {
        setStatus({ type: 'error', msg: `Error: ${err.message}` });
     }
     setLoading(false);
  };

  return (
    <main className="flex-1 overflow-y-auto p-container-padding bg-surface custom-scrollbar flex flex-col">
      {/* Context Toolbar */}
      <div className="flex items-center justify-between mb-8 shrink-0">
        <div>
            <h2 className="font-display-lg text-display-lg text-on-surface mb-1">Export Reports</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Generate detailed lists of all duplicate files and indexing results.
            </p>
        </div>
      </div>

      {status && (
        <div className={`mb-6 p-4 rounded-xl border flex items-center gap-3 ${status.type === 'error' ? 'bg-error-container border-error text-on-error-container' : 'bg-surface-container-high border-primary text-primary'}`}>
          <span className="material-symbols-outlined text-[20px]">
             {status.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="font-body-md text-body-md">{status.msg}</span>
        </div>
      )}

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div 
            className="mode-card bg-surface-container rounded-xl p-6 flex flex-col gap-4 group"
            onClick={() => !loading && handleExport('csv')}
          >
              <div className="w-12 h-12 rounded-full bg-surface-bright flex items-center justify-center group-hover:bg-primary-container group-hover:text-on-primary-container transition-colors duration-200">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-on-primary-container">
                  table
                </span>
              </div>
              <div>
                <h3 className="font-title-sm text-title-sm text-on-surface mb-1">Export to CSV</h3>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Standard comma-separated values format for universal compatibility.</p>
              </div>
          </div>

          <div 
            className="mode-card bg-surface-container rounded-xl p-6 flex flex-col gap-4 group"
            onClick={() => !loading && handleExport('xlsx')}
          >
              <div className="w-12 h-12 rounded-full bg-surface-bright flex items-center justify-center group-hover:bg-tertiary-container group-hover:text-on-tertiary-container transition-colors duration-200">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-on-tertiary-container">
                  table_chart
                </span>
              </div>
              <div>
                <h3 className="font-title-sm text-title-sm text-on-surface mb-1">Export to Excel</h3>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Formatted XLSX file with grouped colors and sorted data.</p>
              </div>
          </div>

          <div 
            className="mode-card bg-surface-container rounded-xl p-6 flex flex-col gap-4 group"
            onClick={() => !loading && handleExport('json')}
          >
              <div className="w-12 h-12 rounded-full bg-surface-bright flex items-center justify-center group-hover:bg-secondary-container group-hover:text-on-secondary-container transition-colors duration-200">
                <span className="material-symbols-outlined text-2xl text-on-surface-variant group-hover:text-on-secondary-container">
                  data_object
                </span>
              </div>
              <div>
                <h3 className="font-title-sm text-title-sm text-on-surface mb-1">Export JSON</h3>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Raw duplicate group data for programmatic processing.</p>
              </div>
          </div>
      </div>
    </main>
  );
}

export default ReportsScreen;
