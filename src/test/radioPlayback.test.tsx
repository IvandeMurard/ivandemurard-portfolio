import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { AmbienceProvider, useAmbience } from '@/components/AmbienceProvider';
import { MoodProvider } from '@/components/MoodProvider';
import { TRACKS } from '@/content/tracks';

class AudioStub {
  static all: AudioStub[] = [];
  src = ''; preload = ''; volume = 0; currentTime = 0; duration = 100;
  playbackRate = 1; paused = true; ended = false;
  onended: (() => void) | null = null; ontimeupdate: (() => void) | null = null;
  load() {}
  constructor() { AudioStub.all.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
function Controls() {
  const a = useAmbience();
  return <><button onClick={a.toggleMute}>toggle</button><button onClick={a.nextTrack}>next</button><button onClick={() => a.setSuspended(true)}>reading</button><output>{a.track}</output></>;
}
const music = () => AudioStub.all.find(a => a.src === TRACKS[0].src)!;
const voice = () => AudioStub.all.find(a => a.src === TRACKS[0].outro)!;
async function start() {
  render(<MoodProvider><AmbienceProvider><Controls /></AmbienceProvider></MoodProvider>);
  await act(async () => { await Promise.resolve(); });
  fireEvent.click(screen.getByText('toggle'));
  await waitFor(() => expect(music().paused).toBe(false));
}
async function beginLink() {
  await act(async () => { music().currentTime = 90; music().ontimeupdate?.(); });
  await waitFor(() => expect(voice().paused).toBe(false));
}
beforeEach(() => {
  localStorage.clear(); AudioStub.all = [];
  vi.stubGlobal('Audio', AudioStub);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));
});
afterEach(() => vi.unstubAllGlobals());
describe('radio playback controls', () => {
  it('holds the next record until the final three seconds of the voice', async () => {
    await start(); await beginLink();
    await act(async () => { music().ended = true; music().onended?.(); });
    expect(screen.getByRole('status').textContent).toBe('0');
    await act(async () => { voice().currentTime = 97; voice().ontimeupdate?.(); });
    expect(screen.getByRole('status').textContent).toBe('1');
    expect(voice().paused).toBe(false);
  });
  it('cuts the radio link short when the visitor changes the record', async () => {
    await start(); await beginLink();
    fireEvent.click(screen.getByText('next'));
    expect(voice().paused).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('1');
    await act(async () => { voice().onended?.(); });
    expect(screen.getByRole('status').textContent).toBe('1');
  });
  it('silences the voice when Rose starts reading', async () => {
    await start(); await beginLink();
    fireEvent.click(screen.getByText('reading'));
    expect(voice().paused).toBe(true);
  });
});
