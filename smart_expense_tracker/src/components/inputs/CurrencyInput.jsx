import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const MAX_DIGITS = 12;

const onlyDigits = (text) => text.replace(/\D/g, "");

const groupDigits = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function CurrencyInput({ value, onValueChange, onBlur, className = "field-input", disabled, ...props }) {
  const inputRef = useRef(null);
  const caretRef = useRef(null);
  const [, setRevision] = useState(0);
  const digits = value ? String(value) : "";
  const display = groupDigits(digits);

  useLayoutEffect(() => {
    const input = inputRef.current;
    const target = caretRef.current;
    caretRef.current = null;
    if (target === null || !input || document.activeElement !== input) return;
    let position = 0;
    let seen = 0;
    while (position < input.value.length && seen < target) {
      if (/\d/.test(input.value[position])) seen += 1;
      position += 1;
    }
    input.setSelectionRange(position, position);
  });

  const handleChange = (event) => {
    const { value: text, selectionStart } = event.target;
    const inputType = event.nativeEvent.inputType;
    let next = onlyDigits(text);
    let caret = onlyDigits(text.slice(0, selectionStart)).length;

    if (next === digits && text.length < display.length) {
      if (inputType === "deleteContentBackward" && caret > 0) {
        next = next.slice(0, caret - 1) + next.slice(caret);
        caret -= 1;
      } else if (inputType === "deleteContentForward") {
        next = next.slice(0, caret) + next.slice(caret + 1);
      }
    }

    caretRef.current = caret;

    if (next.length <= MAX_DIGITS) onValueChange(next);
    setRevision((revision) => revision + 1);
  };

  const handleBlur = (event) => {
    if (/^0\d*$/.test(digits)) onValueChange(digits.replace(/^0+/, ""));
    onBlur?.(event);
  };

  const handleClear = () => {
    onValueChange("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
        Rp
      </span>
      <input
        {...props}
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={display}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={disabled}
        className={`${className} field-input--prefixed mono`}
        style={{ paddingRight: "2.75rem" }}
      />
      {digits && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Kosongkan jumlah"
          className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-slate-400 hover:text-slate-700"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export default CurrencyInput;
