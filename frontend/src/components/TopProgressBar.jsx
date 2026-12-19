import { useEffect, useState } from 'react';
import { subscribeRequests } from '../api/requestTracker';

export default function TopProgressBar() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    let hideTimer;
    const unsubscribe = subscribeRequests((count) => {
      if (count > 0) {
        clearTimeout(hideTimer);
        setActive(true);
      } else {
        hideTimer = setTimeout(() => {
          setActive(false);
        }, 180);
      }
    });

    return () => {
      clearTimeout(hideTimer);
      unsubscribe();
    };
  }, []);

  if (!active) return null;

  return (
    <div className="top-progress-bar" role="progressbar" aria-label="Loading">
      <div className="top-progress-bar-fill" />
    </div>
  );
}
