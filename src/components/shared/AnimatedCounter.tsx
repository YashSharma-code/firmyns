import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  value: string;
  className?: string;
}

export default function AnimatedCounter({ value, className }: AnimatedCounterProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    // Extract numeric part
    const numMatch = value.match(/[\d,.]+/);
    const prevMatch = prevRef.current.match(/[\d,.]+/);

    if (numMatch && prevMatch) {
      const target = parseFloat(numMatch[0].replace(/,/g, ""));
      const start = parseFloat(prevMatch[0].replace(/,/g, ""));
      const prefix = value.slice(0, value.indexOf(numMatch[0]));
      const suffix = value.slice(value.indexOf(numMatch[0]) + numMatch[0].length);

      if (isNaN(target) || isNaN(start) || target === start) {
        setDisplay(value);
        prevRef.current = value;
        return;
      }

      const duration = 600;
      const startTime = performance.now();

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        const current = start + (target - start) * eased;

        const formatted = current.toLocaleString("en-IN", {
          maximumFractionDigits: value.includes(".") ? 2 : 0,
        });
        setDisplay(`${prefix}${formatted}${suffix}`);

        if (progress < 1) requestAnimationFrame(animate);
      };

      requestAnimationFrame(animate);
    } else {
      setDisplay(value);
    }

    prevRef.current = value;
  }, [value]);

  return <span className={className}>{display}</span>;
}
