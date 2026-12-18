import { createPathMorph, getMorphSpringProgress } from '../MorphPaths';
import { PathVerb } from '../PathCommand';
import type { PathCommand } from '../PathCommand';

const FRAME = 16;

function line(y: number): PathCommand[] {
  return [
    [PathVerb.Move, 0, y],
    [PathVerb.Line, 10, y],
  ];
}

function createScheduler() {
  let nextId = 1;
  let timestamp = 0;
  const pending = new Map<number, (timestamp: number) => void>();
  return {
    requestAnimationFrame: jest.fn((callback: (timestamp: number) => void) => {
      const id = nextId++;
      pending.set(id, callback);
      return id;
    }),
    cancelAnimationFrame: jest.fn((id: number) => {
      pending.delete(id);
    }),
    get pendingCount() {
      return pending.size;
    },
    advance(frames: number) {
      for (let i = 0; i < frames; i++) {
        timestamp += FRAME;
        const callbacks = [...pending.values()];
        pending.clear();
        callbacks.forEach((callback) => callback(timestamp));
      }
    },
  };
}

function setup() {
  const scheduler = createScheduler();
  const draw = jest.fn<void, [PathCommand[][]]>();
  const morph = createPathMorph(scheduler, draw);
  const lastDrawn = () => draw.mock.calls[draw.mock.calls.length - 1]?.[0];
  return { scheduler, draw, morph, lastDrawn };
}

describe('getMorphSpringProgress', () => {
  it('eases from 0 and settles on exactly 1', () => {
    expect(getMorphSpringProgress(0)).toBe(0);
    let previous = 0;
    for (let elapsed = FRAME; elapsed < 540; elapsed += FRAME) {
      const progress = getMorphSpringProgress(elapsed);
      expect(progress).toBeGreaterThan(previous);
      expect(progress).toBeLessThan(1);
      previous = progress;
    }
    expect(getMorphSpringProgress(600)).toBe(1);
  });
});

describe('createPathMorph', () => {
  it('shows the first paths without a frame loop', () => {
    const { scheduler, draw, morph } = setup();
    morph.start([line(0)]);
    expect(draw).not.toHaveBeenCalled();
    expect(scheduler.pendingCount).toBe(0);
  });

  it('morphs to the new paths and stops the loop once the spring settles', () => {
    const { scheduler, morph, lastDrawn } = setup();
    morph.start([line(0)]);
    morph.start([line(100)]);
    expect(lastDrawn()).toEqual([line(0)]);

    scheduler.advance(10);
    const middle = lastDrawn()?.[0]?.[0]?.[2] ?? 0;
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(100);

    scheduler.advance(60);
    expect(lastDrawn()).toEqual([line(100)]);
    expect(scheduler.pendingCount).toBe(0);
  });

  it('starts an interrupting morph from the shape on screen', () => {
    const { scheduler, morph, lastDrawn } = setup();
    morph.start([line(0)]);
    morph.start([line(100)]);
    scheduler.advance(10);
    const shown = lastDrawn();

    morph.start([line(-100)]);
    expect(lastDrawn()).toEqual(shown);
    expect(scheduler.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(scheduler.pendingCount).toBe(1);

    scheduler.advance(70);
    expect(lastDrawn()).toEqual([line(-100)]);
  });

  it('stays where it was stopped and resumes from there', () => {
    const { scheduler, draw, morph, lastDrawn } = setup();
    morph.start([line(0)]);
    morph.start([line(100)]);
    scheduler.advance(10);
    const stopped = lastDrawn();

    morph.stop();
    expect(scheduler.pendingCount).toBe(0);
    const drawCount = draw.mock.calls.length;
    scheduler.advance(10);
    expect(draw).toHaveBeenCalledTimes(drawCount);

    morph.start([line(0)]);
    expect(lastDrawn()).toEqual(stopped);
  });

  it('cleans up safely when stopped twice or while idle', () => {
    const { scheduler, morph } = setup();
    morph.stop();
    morph.start([line(0)]);
    morph.start([line(100)]);
    morph.stop();
    morph.stop();
    expect(scheduler.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(scheduler.pendingCount).toBe(0);
  });

  it('jumps paths that cannot morph and morphs the rest', () => {
    const { scheduler, draw, morph, lastDrawn } = setup();
    const longer = [...line(100), [PathVerb.Line, 20, 100]];
    morph.start([line(0), line(0)]);
    morph.start([line(100), longer]);
    expect(lastDrawn()).toEqual([line(0), longer]);

    const drawCount = draw.mock.calls.length;
    morph.start([[], line(0)]);
    morph.start([line(0), []]);
    expect(draw).toHaveBeenCalledTimes(drawCount);
    expect(scheduler.pendingCount).toBe(0);
  });

  it('limits a stalled frame to 64 ms of spring time', () => {
    const { scheduler, morph, lastDrawn } = setup();
    morph.start([line(0)]);
    morph.start([line(100)]);
    scheduler.advance(1);
    const requestFrame = scheduler.requestAnimationFrame.mock.calls;
    const tick = requestFrame[requestFrame.length - 1]?.[0];
    tick?.(10_000);
    expect(lastDrawn()?.[0]?.[0]?.[2]).toBeCloseTo(
      100 * getMorphSpringProgress(64)
    );
  });
});
