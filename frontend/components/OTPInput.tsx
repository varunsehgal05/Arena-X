"use client";
import { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  autoFocus?: boolean;
}

export default function OTPInput({ length = 6, value, onChange, label, autoFocus = false }: OTPInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const [focused, setFocused] = useState(-1);

  // Split value into individual characters
  const digits = value.split("").concat(Array(length).fill("")).slice(0, length);

  const focusInput = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, length - 1));
    inputsRef.current[clamped]?.focus();
  }, [length]);

  useEffect(() => {
    if (autoFocus) {
      setTimeout(() => focusInput(0), 100);
    }
  }, [autoFocus, focusInput]);

  const handleChange = (index: number, rawVal: string) => {
    const digitsOnly = rawVal.replace(/\D/g, "");
    if (!digitsOnly) {
      const arr = digits.slice();
      arr[index] = "";
      onChange(arr.join("").replace(/[^\d]/g, "").slice(0, length));
      return;
    }

    if (digitsOnly.length > 1) {
      const arr = digits.slice();
      for (let i = 0; i < digitsOnly.length && index + i < length; i++) {
        arr[index + i] = digitsOnly[i];
      }
      const newVal = arr.join("").replace(/[^\d]/g, "").slice(0, length);
      onChange(newVal);
      focusInput(Math.min(index + digitsOnly.length, length - 1));
      return;
    }

    const arr = digits.slice();
    arr[index] = digitsOnly;
    const newVal = arr.join("").replace(/[^\d]/g, "").slice(0, length);
    onChange(newVal);
    if (index < length - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[index]) {
        // Clear current digit
        const arr = digits.slice();
        arr[index] = "";
        onChange(arr.join("").replace(/[^\d]/g, ""));
      } else if (index > 0) {
        // Move to previous and clear it
        focusInput(index - 1);
        const arr = digits.slice();
        arr[index - 1] = "";
        onChange(arr.join("").replace(/[^\d]/g, ""));
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusInput(index - 1);
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      focusInput(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (pasted) {
      onChange(pasted);
      // Focus the next empty slot or the last one
      focusInput(Math.min(pasted.length, length - 1));
    }
  };

  return (
    <div>
      {label && (
        <label style={{
          display: "block",
          fontFamily: "var(--font-data)",
          fontSize: "0.65rem",
          color: "var(--outline)",
          marginBottom: 8,
          letterSpacing: "0.08em",
        }}>
          {label}
        </label>
      )}
      <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
        {Array.from({ length }).map((_, i) => (
          <motion.input
            key={i}
            ref={el => { inputsRef.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digits[i] || ""}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={() => setFocused(i)}
            onBlur={() => setFocused(-1)}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.04, type: "spring", stiffness: 400, damping: 25 }}
            style={{
              width: 44,
              height: 52,
              textAlign: "center",
              fontSize: "1.4rem",
              fontWeight: 800,
              fontFamily: "var(--font-headline)",
              color: digits[i] ? "#fff" : "var(--outline)",
              background: digits[i]
                ? "rgba(188,19,254,0.08)"
                : "var(--surface-dim)",
              border: `2px solid ${
                focused === i
                  ? "rgba(0,238,252,0.6)"
                  : digits[i]
                  ? "rgba(188,19,254,0.3)"
                  : "rgba(255,255,255,0.08)"
              }`,
              borderRadius: 10,
              outline: "none",
              transition: "border-color 0.2s, background 0.2s, box-shadow 0.2s",
              boxShadow: focused === i
                ? "0 0 0 2px rgba(0,238,252,0.15), 0 0 20px rgba(0,238,252,0.08)"
                : digits[i]
                ? "0 0 12px rgba(188,19,254,0.1)"
                : "none",
              caretColor: "var(--cyan)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
