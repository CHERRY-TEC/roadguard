export default function Field({ label, htmlFor, error, hint, required, children }) {
  return (
    <div>
      <label className="label-base" htmlFor={htmlFor}>{label}{required && <span className="ml-0.5 text-rose-500">*</span>}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">{error}</p>
        : hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}
