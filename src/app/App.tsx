import '@fontsource-variable/saira/wdth.css';
import './styles/global.css';
import { useEffect } from 'react';
import { startAutosave } from '@/entities/voxel';
import { WorkshopPage } from '@/pages/workshop';

export function App() {
  useEffect(startAutosave, []);
  return <WorkshopPage />;
}
