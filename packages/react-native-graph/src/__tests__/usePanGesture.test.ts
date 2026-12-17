import type { PanGesture } from 'react-native-gesture-handler';

jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('react-native-reanimated', () => ({}));

import { activatePanGesture } from '../hooks/usePanGesture';

interface MockGesture {
  activateAfterLongPress: jest.Mock;
  activeOffsetX: jest.Mock;
  failOffsetY: jest.Mock;
}

// Only the activation methods are mocked, so the cast to PanGesture is safe here.
function createGesture(): MockGesture & PanGesture {
  const gesture: MockGesture = {
    activateAfterLongPress: jest.fn(() => gesture),
    activeOffsetX: jest.fn(() => gesture),
    failOffsetY: jest.fn(() => gesture),
  };
  return gesture as unknown as MockGesture & PanGesture;
}

it('activates after a long press when no horizontal slop is set', () => {
  const gesture = createGesture();

  activatePanGesture(gesture, { holdDuration: 300 });

  expect(gesture.activateAfterLongPress).toHaveBeenCalledWith(300);
  expect(gesture.activeOffsetX).not.toHaveBeenCalled();
  expect(gesture.failOffsetY).not.toHaveBeenCalled();
});

it('activates on horizontal movement and fails on vertical movement', () => {
  const gesture = createGesture();

  activatePanGesture(gesture, {
    holdDuration: 300,
    horizontalSlop: 8,
  });

  expect(gesture.activateAfterLongPress).not.toHaveBeenCalled();
  expect(gesture.activeOffsetX).toHaveBeenCalledWith([-8, 8]);
  expect(gesture.failOffsetY).toHaveBeenCalledWith([-8, 8]);
});
