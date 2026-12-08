import React from 'react';
import { Check } from 'lucide-react';

export default function Checkbox({
  id,
  checked = false,
  onChange,
  label,
  description,
  required = false,
  disabled = false,
  error = false,
  className = '',
}) {
  return (
    <label
      htmlFor={id}
      className={`group flex items-start gap-3 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <span className="relative flex items-center justify-center mt-0.5 shrink-0">
        <input
          id={id}
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(e) => onChange?.(e.target.checked, e)}
          disabled={disabled}
          aria-required={required}
          aria-invalid={error}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-150 ${
            checked
              ? 'bg-[#dfa06e] border-[#dfa06e] text-[#090807] shadow-sm shadow-[#dfa06e]/30'
              : error
              ? 'bg-[#14110e] border-red-400/80 group-hover:border-red-300'
              : 'bg-[#14110e] border-[#b5aba0]/60 group-hover:border-[#dfa06e]'
          } peer-focus-visible:ring-2 peer-focus-visible:ring-[#dfa06e]/60 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#090807]`}
        >
          {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </span>
      </span>

      {(label || description) && (
        <span className="flex-1 text-xs leading-relaxed">
          {label && (
            <span className="text-[#e8dfd5] group-hover:text-white font-medium transition-colors">
              {label}
              {required && <span className="text-[#dfa06e] ml-1">*</span>}
            </span>
          )}
          {description && <span className="block text-[11px] text-[#787067] mt-0.5">{description}</span>}
        </span>
      )}
    </label>
  );
}
