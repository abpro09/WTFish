type NumericalBoxProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
};

export function NumericalBox({ id, value, onChange, invalid }: NumericalBoxProps) {
  return (
    <div className="mt-7 max-w-xs">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        Numerical answer
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-400 bg-white px-4 py-3 text-base text-slate-950 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
      />
      {invalid && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">
          Enter a complete number, such as 0, -2 or 1.5.
        </p>
      )}
    </div>
  );
}
