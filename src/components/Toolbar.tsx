import { HandIcon, MousePointer, PlayIcon, RouteIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { InteractionMode } from '../experience';
import useExperience from '../hooks/useExperience';
import { Button } from './ui/button';
import { Spinner } from './ui/spinner';

const MODES = [
  { key: 'pan', title: 'Panning tools', icon: HandIcon },
  { key: 'selection', title: 'Selection tools', icon: MousePointer },
  { key: 'route', title: 'Route navigation', icon: RouteIcon },
] as const;

export default function Toolbar() {
  const experience = useExperience();

  const [running, setRunning] = useState(false);

  const [mode, setMode] = useState<InteractionMode>('pan');

  function runNavigationPlan() {
    setRunning(true);

    setTimeout(() => {
      setRunning(false);
    }, 2000);
  }

  useEffect(() => {
    experience.setInteractionMode(mode);
  }, [mode, experience]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMode('pan');
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className='absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 flex-row flex-nowrap gap-2'>
      {/* Actions */}
      <div className='border-border rounded-lg border p-2 backdrop-blur-lg'>
        <div className='flex flex-row flex-nowrap gap-1'>
          {MODES.map((value) => {
            const Icon = value.icon;
            return (
              <Button
                key={value.key}
                size='icon-lg'
                title={value.title}
                variant={mode === value.key ? 'default' : 'ghost'}
                onClick={() => setMode(value.key)}
              >
                <Icon />
              </Button>
            );
          })}
        </div>
      </div>
      <div className='border-border inline-flex items-center rounded-lg border p-2 backdrop-blur-lg'>
        <Button
          size='lg'
          className='bg-emerald-500 px-4 hover:bg-emerald-400'
          disabled={running}
          onClick={runNavigationPlan}
        >
          {running ? <Spinner /> : <PlayIcon />}
          Start
        </Button>
      </div>
    </div>
  );
}
