export default function Card({
  children,
  className = '',
  padding = 'p-6',
  ...props
}) {
  return (
    <div
      className={`bg-surface-panel border border-surface-border rounded-xl ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
