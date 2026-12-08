import { useContext } from 'react';
import { AppContext } from '../app/context';

export default function useExperience() {
  const exp = useContext(AppContext);

  if (!exp) throw new Error('useExperience must be used within a ready Provider');

  return exp;
}
