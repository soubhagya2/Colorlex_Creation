import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

const DEFAULT_INPUT_CLS =
  'w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition';

/** Password input with a show/hide eye toggle button. */
export default function PasswordInput({
  value,
  onChange,
  placeholder = '••••••••',
  required = true,
  inputClassName = DEFAULT_INPUT_CLS,
  id,
  name,
  autoComplete,
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${inputClassName} pr-10 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        title={showPassword ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 transition-colors focus:outline-none focus:text-slate-200"
      >
        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}
