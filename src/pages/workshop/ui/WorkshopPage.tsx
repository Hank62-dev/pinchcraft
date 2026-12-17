import { useEffect, useRef, useState } from 'react';
import { CameraFeed, useTracking } from '@/features/track-hands';
import { notify } from '@/shared/ui';
import { CommandBar } from '@/widgets/command-bar';
import { GestureGuide } from '@/widgets/gesture-guide';
import { StartScreen } from '@/widgets/start-screen';
import { StatusReadout } from '@/widgets/status-readout';
import { ToolDial } from '@/widgets/tool-dial';
import { Workbench } from '@/widgets/workbench';

export function WorkshopPage() {
  const [working, setWorking] = useState(false);
  const workingRef = useRef(working);
  workingRef.current = working;
  const [guideOpen, setGuideOpen] = useState(() => innerWidth >= 900);

  useEffect(
    () =>
      useTracking.subscribe((s, prev) => {
        if (s.status === prev.status) return;
        if (s.status === 'live') setWorking(true);
        // Lỗi ở màn hình chờ đã hiện tại chỗ. Đang dựng thì báo bằng thông báo.
        if (s.status === 'error' && s.error && workingRef.current) notify(s.error, 'error');
      }),
    [],
  );

  return (
    <main>
      <CameraFeed />
      <Workbench active={working} />
      {working ? (
        <>
          <StatusReadout />
          <ToolDial />
          <CommandBar guideOpen={guideOpen} onToggleGuide={() => setGuideOpen((v) => !v)} />
          {guideOpen && <GestureGuide />}
        </>
      ) : (
        <StartScreen onSkipCamera={() => setWorking(true)} />
      )}
    </main>
  );
}
