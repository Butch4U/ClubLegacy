import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HelpTipProps {
  title: string;
  text: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

export const HelpTip: React.FC<HelpTipProps> = ({
  title,
  text,
  align = 'left',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const alignClasses =
    align === 'right'
      ? 'right-0'
      : align === 'center'
      ? 'left-1/2 -translate-x-1/2'
      : 'left-0';

  return (
    <span ref={rootRef} className={`relative inline-flex items-center align-middle ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Help: ${title}`}
        aria-expanded={open}
        title={`How ${title} works`}
        className={`inline-flex items-center justify-center w-4 h-4 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] ${
          open
            ? 'text-[#38BDF8] bg-[#0088FF]/20'
            : 'text-slate-400 hover:text-[#38BDF8] hover:bg-[#0088FF]/15'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="region"
          aria-label={title}
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-full mt-2 z-[65] w-64 sm:w-72 max-h-[220px] overflow-y-auto modal-scroll-body rounded-xl border border-[#0088FF]/55 bg-[#081122] p-3 text-left shadow-2xl shadow-black/75 ${alignClasses}`}
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <span className="font-display text-xs font-bold text-white leading-snug">{title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help tip"
              className="text-slate-400 hover:text-white p-0.5 rounded shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed font-normal normal-case tracking-normal">
            {text}
          </p>
        </div>
      )}
    </span>
  );
};
