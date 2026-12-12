import React from 'react';
import { Flame } from 'lucide-react';

interface SpecialPlayerTagProps {
  label?: string;
  size?: 'xs' | 'sm';
  showIcon?: boolean;
  className?: string;
}

export const SpecialPlayerTag: React.FC<SpecialPlayerTagProps> = ({
  label = 'PRODIGY',
  size = 'xs',
  showIcon = true,
  className = '',
}) => {
  const sizeClass = size === 'sm' ? 'text-sm' : 'text-[12px]';
  return (
    <span
      className={`font-special-player inline-flex items-center gap-0.5 leading-none whitespace-nowrap ${sizeClass} ${className}`}
    >
      {showIcon && <Flame className="w-3 h-3 text-[#FF2800] shrink-0" />}
      <span>{label}</span>
    </span>
  );
};
