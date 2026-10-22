import { forwardRef } from 'react';

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    disabled = false,
    loading = false,
    type = 'button',
    ...props
  },
  ref
) {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none';

  const variants = {
    primary: 'bg-brand-600 hover:bg-brand-700 text-white focus-visible:outline-brand-600',
    secondary: 'bg-surface-subtle hover:bg-surface-border text-ink-primary focus-visible:outline-surface-border',
    outline: 'border border-surface-border hover:bg-surface-subtle text-ink-primary focus-visible:outline-brand-600',
    ghost: 'hover:bg-surface-subtle text-ink-secondary hover:text-ink-primary focus-visible:outline-brand-600',
    danger: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 focus-visible:outline-rose-600',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-6 py-2.5 gap-2.5',
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1.5" />
      ) : null}
      {children}
    </button>
  );
});

export default Button;
