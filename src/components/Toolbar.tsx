import { HandIcon, MousePointer } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { InteractionMode } from '../experience';
import useExperience from '../hooks/useExperience';
import { Button } from './ui/button';

const MODES = [
  { key: 'pan', title: 'Panning tools', icon: HandIcon },
  { key: 'selection', title: 'Selection tools', icon: MousePointer },
] as const;

export default function Toolbar() {
  const experience = useExperience();

  const [mode, setMode] = useState<InteractionMode>('pan');

  useEffect(() => {
    experience.setInteractionMode(mode);
  }, [mode, experience]);

  return (
    <div className='border-border absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-lg border p-2 backdrop-blur-lg'>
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
  );
}
