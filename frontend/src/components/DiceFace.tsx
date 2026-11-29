import { useEffect, useState } from "react";

const pipPositions: Record<number, number[]> = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

const DiceFace = ({ value, rolling }: { value: number | null; rolling: boolean }) => {
  const [preview, setPreview] = useState(value || 1);

  useEffect(() => {
    if (!rolling) {
      if (value) setPreview(value);
      return;
    }
    const timer = window.setInterval(() => {
      setPreview((current) => (current === 6 ? 1 : current + 1));
    }, 90);
    return () => window.clearInterval(timer);
  }, [rolling, value]);

  const face = rolling ? preview : value || 1;

  return (
    <div
      className={`dice-face ${rolling ? "rolling" : ""}`}
      role="img"
      aria-label={rolling ? "Dice rolling" : `Dice shows ${face}`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={pipPositions[face].includes(i + 1) ? "pip visible" : "pip"}
        />
      ))}
    </div>
  );
};

export default DiceFace;
