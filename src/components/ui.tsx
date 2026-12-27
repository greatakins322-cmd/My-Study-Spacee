import React from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BRAND_LOGO_URL } from '../shared/catalog';
import { initialsOf } from '../lib/utils';

export function BrandLogo({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt="My Study Space"
      referrerPolicy="no-referrer"
      className={`object-contain select-none ${className}`}
    />
  );
}

export function SubPageHeader({
  title,
  onBack,
  rightAction,
}: {
  title: string;
  onBack: () => void;
  rightAction?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-20 bg-[#FFFDFC]/95 backdrop-blur-md border-b border-[#E8E5EA] px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="w-10 h-10 rounded-full bg-[#F5F4F6] hover:bg-[#F1EAF6] flex items-center justify-center text-[#242126] transition-colors shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h1 className="text-base font-bold text-[#242126] truncate">{title}</h1>
      <div className="w-10 h-10 flex items-center justify-end shrink-0">{rightAction}</div>
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'md'
        ? 'w-11 h-11 text-sm'
        : size === 'lg'
          ? 'w-14 h-14 text-base'
          : 'w-20 h-20 text-xl';

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#E8E5EA] shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} rounded-full bg-[#F1EAF6] text-[#4B0B78] font-bold flex items-center justify-center border border-[#E8E5EA] shrink-0`}
      aria-label={name}
    >
      {initialsOf(name)}
    </div>
  );
}

export function VerifiedLabel({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#31966A] whitespace-nowrap shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5" />
      {compact ? 'Verified' : 'ID & Transcript Verified'}
    </span>
  );
}

export function DemoNote({ label = 'Demo preview record' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#77717D] whitespace-nowrap">
      <ShieldCheck className="w-3 h-3" />
      {label}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#E8E5EA] bg-white p-8 text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#F1EAF6] text-[#4B0B78] flex items-center justify-center mx-auto mb-3">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[#242126] mb-1">{title}</h3>
      <p className="text-sm text-[#77717D] max-w-sm mx-auto mb-4">{body}</p>
      {action}
    </div>
  );
}

export function ProgressBar({ value, color = 'purple' }: { value: number; color?: 'purple' | 'green' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full h-2.5 rounded-full bg-[#E8E5EA] overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${color === 'green' ? 'bg-[#31966A]' : 'bg-[#4B0B78]'}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
