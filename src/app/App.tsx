import type OpenSeadragon from 'openseadragon';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import OpenFailedAlert from '../components/OpenFailedAlert';
import Toolbar from '../components/Toolbar';
import Experience from '../experience';
import { pixelToWorld } from '../experience/utils/map';
import { AppContext } from './context';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);

  const experienceRef = useRef<Experience | null>(null);

  const [experience, setExperience] = useState<Experience | null>(null);

  const destoryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [error, setError] = useState<OpenSeadragon.OpenFailedEvent | null>(null);

  const handleOnClick = (e: OpenSeadragon.CanvasClickEvent, exp: Experience) => {
    if (!e.quick) return;

    const viewportPosition = exp.viewer.viewport.pointFromPixel(e.position, true);
    const imagePoint = exp.viewer.viewport.viewportToImageCoordinates(viewportPosition);
    const rosPosition = pixelToWorld(imagePoint.x, imagePoint.y, exp.mapMeta);

    toast.info(`X: ${rosPosition.x.toFixed(5)} · Y: ${rosPosition.y.toFixed(5)}`);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    if (destoryTimerRef.current) {
      clearTimeout(destoryTimerRef.current);
      destoryTimerRef.current = null;
    }

    if (!experienceRef.current) {
      const exp = new Experience('/map.dzi', containerRef.current);
      exp.viewer.addHandler('open-failed', setError);
      exp.viewer.addHandler('canvas-click', (e) => handleOnClick(e, exp));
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
        {experience && (
          <>
            <Toolbar />
          </>
        )}
      </div>
    </AppContext.Provider>
  );
}
