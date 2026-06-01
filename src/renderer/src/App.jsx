import React, { useState } from 'react';
import Sidebar from './Sidebar';
import SetupScreen from './SetupScreen';
import DashboardScreen from './DashboardScreen';
import ScanScreen from './ScanScreen';
import TrashScreen from './TrashScreen';
import ReportsScreen from './ReportsScreen';
import OrganizeScreen from './OrganizeScreen';
import SupportModal from './SupportModal';

function App() {
  const [activeTab, setActiveTab] = useState('setup');
  const [showSupport, setShowSupport] = useState(false);

  const getScreenTitle = () => {
    switch (activeTab) {
      case 'setup': return 'PhotoVault Deduplicator';
      case 'scan': return 'Active Scan: PhotoVault Deduplicator';
      case 'results': return 'PhotoVault Deduplicator - Results';
      case 'organize': return 'PhotoVault Deduplicator - Organize Media';
      case 'trash': return 'PhotoVault Deduplicator - Trash';
      case 'reports': return 'PhotoVault Deduplicator - Reports';
      default: return 'PhotoVault Deduplicator';
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface">
      {/* Sidebar Component */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onSupportClick={() => setShowSupport(true)} />
      
      {/* Main Content Area */}
      <div className="ml-sidebar-width flex-1 flex flex-col h-full bg-surface">
        {/* TopAppBar */}
        <header className="flex items-center justify-between px-gutter w-full h-16 border-b border-outline-variant bg-surface shrink-0 z-40">
           <div className="font-title-sm text-title-sm font-semibold text-on-surface">
               {getScreenTitle()}
           </div>
           {activeTab === 'results' && (
             <div className="relative w-96">
               <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>
               <input 
                 className="w-full bg-surface-container-high border-none rounded-full py-1.5 pl-10 pr-4 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary focus:bg-surface-bright transition-colors outline-none" 
                 placeholder="Search paths..." 
                 type="text"
               />
             </div>
           )}
        </header>

        {/* Dynamic Page Content */}
        {activeTab === 'setup' && <SetupScreen onScanStarted={() => setActiveTab('scan')} />}
        {activeTab === 'scan' && <ScanScreen setActiveTab={setActiveTab} />}
        {activeTab === 'results' && <DashboardScreen />}
        {activeTab === 'organize' && <OrganizeScreen setActiveTab={setActiveTab} />}
        {activeTab === 'trash' && <TrashScreen />}
        {activeTab === 'reports' && <ReportsScreen />}
      </div>
      {showSupport && <SupportModal onClose={() => setShowSupport(false)} />}
    </div>
  );
}

export default App;
