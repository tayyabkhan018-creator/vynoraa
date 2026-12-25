export default function FormMessage({ tone = 'error', children }) {
  const isError = tone === 'error';
  const colours = isError
    ? 'bg-rose-50 border-rose-200 text-rose-800'
    : 'bg-emerald-50 border-emerald-200 text-emerald-800';
  return (
    <div role={isError ? 'alert' : 'status'} className={`mb-6 p-4 rounded-xl border text-base leading-snug ${colours}`}>
      {children}
    </div>
  );
}
