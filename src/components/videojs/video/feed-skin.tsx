'use client';

// Takusa Verse: a slim skin for clips in the feed, built from the same
// parts as the full skin (./skin.tsx). A progress bar, the time left, volume
// (mute, with a slider on hover or focus) and fullscreen, plus whatever the
// feed puts in `lead` at the start of the bar. It has no tap gestures of
// its own: the feed decides what a click on the clip does, and ignores
// clicks inside the bar.

import '../styles/video/base.css';
import { Controls, Time } from '@videojs/react';
import type { ComponentProps, ReactNode } from 'react';

import { BufferingIndicator } from '@/components/videojs/ui/buffering-indicator';
import { Container } from '@/components/videojs/ui/container';
import { ErrorDialog } from '@/components/videojs/ui/error-dialog';
import { FullscreenButton } from '@/components/videojs/ui/fullscreen-button';
import { Poster } from '@/components/videojs/ui/poster';
import { TimeSlider } from '@/components/videojs/ui/time-slider';
import { VolumePopover } from '@/components/videojs/ui/volume-popover';
import { cn } from '@/lib/resolve-class-name';

import { VideoHotkeys } from './behaviors/hotkeys';

export interface FeedVideoSkinProps extends Omit<NonNullable<ComponentProps<typeof Container>>, 'children'> {
  children?: ReactNode;
  /** Shown at the start of the control bar */
  lead?: ReactNode;
  /** Shown over the clip at all times, above the controls */
  overlay?: ReactNode;
}

export function FeedVideoSkin({ children, className, lead, overlay, ...props }: FeedVideoSkinProps) {
  return (
    <Container className={cn('cursor-pointer', className)} data-theme="default" data-preset="video" {...props}>
      {children}
      <Poster />
      <BufferingIndicator />
      <ErrorDialog />

      <Controls.Root>
        <Controls.Backdrop
          className={cn(
            'pointer-events-none absolute inset-0 z-10 rounded-[inherit]',
            'bg-(image:--media-controls-gradient) bg-bottom bg-no-repeat bg-size-[100%_var(--media-controls-bottom-gradient-height)]',
            'transition-opacity duration-media-controls ease-out not-data-visible:opacity-0'
          )}
        />
        <Controls.Content
          className={cn(
            'absolute inset-x-2 bottom-2 z-30 flex items-center gap-2.5 rounded-media-controls p-1 pe-1.5',
            'bg-media-popover text-media-popover-foreground',
            'transition-[opacity,translate] duration-media-controls-enter ease-out',
            'not-data-visible:pointer-events-none not-data-visible:translate-y-media-hidden-offset not-data-visible:opacity-0'
          )}
          data-clip-controls=""
        >
          {lead}
          <TimeSlider className="min-w-0! flex-1" />
          <Time.Value
            type="remaining"
            className="film-edge tabular-nums text-media-sm data-unavailable:opacity-50"
          />
          <VolumePopover />
          <FullscreenButton />
        </Controls.Content>
      </Controls.Root>

      {overlay}
      <VideoHotkeys />
    </Container>
  );
}
