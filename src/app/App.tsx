import type OpenSeadragon from 'openseadragon';
import { useEffect, useRef, useState } from 'react';
import OpenFailedAlert from '../components/OpenFailedAlert';
import Experience from '../experience';
import { AppContext } from './context';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);

  const experienceRef = useRef<Experience | null>(null);

  const [experience, setExperience] = useState<Experience | null>(null);

  const destoryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [error, setError] = useState<OpenSeadragon.OpenFailedEvent | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (destoryTimerRef.current) {
      clearTimeout(destoryTimerRef.current);
      destoryTimerRef.current = null;
    }

    if (!experienceRef.current) {
      const exp = new Experience('/map.dzi', containerRef.current);
      exp.viewer.addHandler('open-failed', setError);
      exp.render();

      experienceRef.current = exp;
    }
    setExperience(experienceRef.current);

    return () => {
      destoryTimerRef.current = setTimeout(() => {
        experienceRef.current?.destory();
        experienceRef.current = null;
        destoryTimerRef.current = null;
      }, 0);
    };
  }, []);

  return (
    <AppContext.Provider value={experience}>
      <div ref={containerRef} className='w-dvw h-dvh relative overflow-hidden'>
        {error && <OpenFailedAlert error={error} />}
      </div>
    </AppContext.Provider>
  );
}
