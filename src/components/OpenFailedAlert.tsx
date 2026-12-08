import { AlertTriangleIcon, XIcon } from 'lucide-react';
import type OpenSeadragon from 'openseadragon';
import { Alert, AlertAction, AlertDescription, AlertTitle } from './ui/alert';
import { Button } from './ui/button';

export default function OpenFailedAlert({ error }: { error: OpenSeadragon.OpenFailedEvent }) {
  return (
    <div className='absolute top-2 left-2'>
      <Alert className='border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50'>
        <AlertAction>
          <Button variant='ghost'>
            <XIcon />
          </Button>
        </AlertAction>
        <AlertTriangleIcon />
        <AlertTitle>{error.message}</AlertTitle>
        <AlertDescription>
          <pre>filepath: {error.source.url}</pre>
        </AlertDescription>
      </Alert>
    </div>
  );
}
