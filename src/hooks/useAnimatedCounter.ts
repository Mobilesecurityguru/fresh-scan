import { useState, useEffect } from 'react';

export function useAnimatedCounter(
  endValue: number,
  duration: number = 1000,
  startOnMount: boolean = true
) {
  const [count, setCount] = useState(startOnMount ? 0 : endValue);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (!startOnMount || hasAnimated) return;

    let startTime: number | null = null;
    const startValue = 0;

    const animate = (currentTime: number) => {
      if (startTime === null) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = startValue + (endValue - startValue) * easeOutQuart;

      setCount(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setHasAnimated(true);
      }
    };

    requestAnimationFrame(animate);
  }, [endValue, duration, startOnMount, hasAnimated]);

  return count;
}
