import type OpenSeadragon from 'openseadragon';
import { useEffect, useRef, useState } from 'react';
import OpenFailedAlert from '../components/OpenFailedAlert';
import Experience from '../experience';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);

  const viewerRef = useRef<Experience | null>(null);

  const destoryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [error, setError] = useState<OpenSeadragon.OpenFailedEvent | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (destoryTimerRef.current) {
      clearTimeout(destoryTimerRef.current);
      destoryTimerRef.current = null;
    }

    if (!viewerRef.current) {
      const experience = new Experience('/map.dzi', containerRef.current);
      experience.viewer.addHandler('open-failed', setError);
      viewerRef.current = experience;
    }

    return () => {
      destoryTimerRef.current = setTimeout(() => {
        viewerRef.current?.destory();
        viewerRef.current = null;
      }, 0);
    };
  }, []);

  return (
    <div ref={containerRef} className='w-dvw h-dvh relative'>
      {error && <OpenFailedAlert error={error} />}
    </div>
  );
}
