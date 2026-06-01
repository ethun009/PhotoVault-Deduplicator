import React from 'react';

const Sidebar = ({ activeTab, setActiveTab, onSupportClick }) => {
  const tabs = [
    { id: 'setup', label: 'Dashboard', icon: 'dashboard' },
    { id: 'scan', label: 'Scan', icon: 'radar' },
    { id: 'results', label: 'Results', icon: 'checklist' },
    { id: 'organize', label: 'Organize', icon: 'folder_managed' },
    { id: 'trash', label: 'Trash', icon: 'delete' },
    { id: 'reports', label: 'Reports', icon: 'analytics' },
  ];

  return (
    <nav className="fixed left-0 top-0 h-full w-sidebar-width bg-surface-container border-r border-outline-variant flex flex-col py-6 px-4 gap-2 z-50">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-4 mb-6">
        <div className="w-8 h-8 rounded-lg bg-primary-container flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-on-primary-container text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            photo_library
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-headline-md text-headline-md font-bold text-primary tracking-tight leading-none">PhotoVault</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant leading-none mt-1">Deduplicator</span>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex flex-col gap-1 flex-grow">
        {tabs.map(tab => (
          <a
            key={tab.id}
            onClick={(e) => { e.preventDefault(); setActiveTab(tab.id); }}
            className={`flex items-center gap-3 px-4 py-2 font-title-sm text-title-sm rounded-xl transition-all duration-200 active:scale-[0.98] cursor-pointer ${
              activeTab === tab.id
                ? "bg-secondary-container text-on-secondary-container"
                : "text-on-surface-variant hover:bg-surface-bright hover:text-on-surface"
            }`}
          >
            <span
              className={`material-symbols-outlined ${activeTab === tab.id ? 'filled-icon' : ''}`}
            >
              {tab.icon}
            </span>
            {tab.label}
          </a>
        ))}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col gap-1 mt-auto pt-4 border-t border-outline-variant">
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); onSupportClick && onSupportClick(); }}
          className="flex items-center gap-3 px-4 py-2 text-on-surface-variant font-body-md text-body-md hover:bg-surface-bright hover:text-on-surface transition-all duration-200 rounded-xl active:scale-[0.98]"
        >
          <span className="material-symbols-outlined">help</span>
          Support
        </a>
      </div>
    </nav>
  );
};

export default Sidebar;
