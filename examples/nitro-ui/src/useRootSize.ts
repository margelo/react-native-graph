import { useMemo, useSyncExternalStore } from 'react';
import { useRootContext } from 'nitro-ui-renderer';

/** The size of the root view in points. NitroUI has no `useWindowDimensions`. */
export function useRootSize() {
  const controller = useRootContext();
  const store = useMemo(() => {
    const view = controller.view;
    let snapshot = { width: 0, height: 0 };
    return {
      getSnapshot: () => {
        const { width, height } = view.getFrame();
        if (width !== snapshot.width || height !== snapshot.height)
          snapshot = { width, height };
        return snapshot;
      },
      subscribe: (onChange: () => void) =>
        controller.addOnSizeChangedListener(onChange).remove,
    };
  }, [controller]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
