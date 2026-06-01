import React from 'react';

const CONTACT_LINKS = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    sub: 'Chat with developer',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
    color: 'text-[#25D366]',
    bg: 'hover:bg-[#25D366]/10 border-[#25D366]/30',
    url: 'https://wa.me/8801914553915',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    sub: 'Message on Telegram',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    ),
    color: 'text-[#2AABEE]',
    bg: 'hover:bg-[#2AABEE]/10 border-[#2AABEE]/30',
    url: 'https://t.me/ethun009',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    sub: 'Subscribe to channel',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
    color: 'text-[#FF0000]',
    bg: 'hover:bg-[#FF0000]/10 border-[#FF0000]/30',
    url: 'https://youtube.com/@ethun009',
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    sub: 'Visit developer website',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
    color: 'text-primary',
    bg: 'hover:bg-primary/10 border-primary/30',
    url: 'https://ethun009.vercel.app',
  },
];

const SupportModal = ({ onClose }) => {
  const openUrl = (url) => {
    if (window.electron) {
      window.electron.ipcRenderer.invoke('open-external', url);
    } else {
      window.open(url, '_blank');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center"
      onClick={onClose}
    >
      {/* Backdrop blur */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal Card */}
      <div
        className="relative z-10 w-full max-w-md mx-4 bg-surface-container border border-outline-variant rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-6 pt-6 pb-4 border-b border-outline-variant bg-surface-container-high">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-on-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                support_agent
              </span>
            </div>
            <div>
              <h2 className="font-title-lg text-title-lg font-bold text-on-surface">Contact Developer</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Ethun Pandey — PhotoVault v1.0.0</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-bright text-on-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Buttons */}
        <div className="p-6 flex flex-col gap-3">
          {CONTACT_LINKS.map((link) => (
            <button
              key={link.id}
              onClick={() => openUrl(link.url)}
              className={`flex items-center gap-4 w-full px-4 py-3.5 rounded-xl border transition-all duration-200 active:scale-[0.98] group ${link.bg}`}
            >
              <span className={`${link.color} shrink-0 transition-transform group-hover:scale-110`}>
                {link.icon}
              </span>
              <div className="flex flex-col text-left">
                <span className={`font-title-sm text-title-sm font-semibold ${link.color}`}>{link.label}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">{link.sub}</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant ml-auto text-[18px] opacity-50 group-hover:opacity-100 transition-opacity">
                open_in_new
              </span>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 text-center">
          <p className="font-body-sm text-body-sm text-on-surface-variant opacity-60">
            PhotoVault Deduplicator • Made with ❤️ by Ethun Pandey
          </p>
        </div>
      </div>
    </div>
  );
};

export default SupportModal;
