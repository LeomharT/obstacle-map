import { createContext } from 'react';
import type Experience from '../experience';

type AppContextValue = Experience | null;

export const AppContext = createContext({} as AppContextValue);
