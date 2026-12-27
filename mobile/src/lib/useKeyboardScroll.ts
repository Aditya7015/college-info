import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  TextInput,
  useWindowDimensions,
} from 'react-native';

type MeasurableTarget = {
  measureInWindow?: (
    cb: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

export function useKeyboardScroll(basePaddingBottom = 32) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollYRef = useRef(0);
  const kbTopRef = useRef<number | null>(null);
  const [kbHeight, setKbHeight] = useState(0);
  const { height: windowHeight } = useWindowDimensions();

  const scrollInputIntoView = useCallback(
    (explicitTarget?: unknown) => {
      const focused =
        (explicitTarget as MeasurableTarget | undefined) ??
        (TextInput.State.currentlyFocusedInput?.() as
          | MeasurableTarget
          | undefined);

      if (!focused || typeof focused.measureInWindow !== 'function') return;

      focused.measureInWindow((_x, y, _w, h) => {
        if (!Number.isFinite(y) || !Number.isFinite(h)) return;
        const kbTop =
          kbTopRef.current !== null
            ? kbTopRef.current
            : kbHeight > 0
            ? windowHeight - kbHeight
            : windowHeight * 0.56;

        const safeBottom = kbTop - 28;
        const inputBottom = y + h;

        if (inputBottom > safeBottom) {
          const delta = inputBottom - safeBottom;
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollYRef.current + delta),
            animated: true,
          });
        } else if (y < 76) {
          const delta = 76 - y;
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollYRef.current - delta),
            animated: true,
          });
        }
      });
    },
    [kbHeight, windowHeight],
  );

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const s1 = Keyboard.addListener(showEvt, (e) => {
      const reportedH = e.endCoordinates?.height ?? 300;
      const screenY = e.endCoordinates?.screenY;
      const computedTop =
        screenY && screenY > 0 ? screenY : windowHeight - reportedH;
      const effectiveH = Math.max(reportedH, windowHeight - computedTop);

      kbTopRef.current = computedTop;
      setKbHeight(effectiveH);

      setTimeout(() => scrollInputIntoView(), 80);
      setTimeout(() => scrollInputIntoView(), 240);
    });

    const s2 = Keyboard.addListener(hideEvt, () => {
      kbTopRef.current = null;
      setKbHeight(0);
    });

    return () => {
      s1.remove();
      s2.remove();
    };
  }, [scrollInputIntoView, windowHeight]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const handleInputFocus = useCallback(() => {
    setTimeout(() => scrollInputIntoView(), 110);
    setTimeout(() => scrollInputIntoView(), 280);
  }, [scrollInputIntoView]);

  return {
    scrollRef,
    kbHeight,
    contentPaddingBottom: Math.max(
      basePaddingBottom,
      kbHeight > 0 ? kbHeight + 64 : basePaddingBottom,
    ),
    scrollProps: {
      ref: scrollRef,
      onScroll,
      scrollEventThrottle: 16 as const,
      keyboardShouldPersistTaps: 'handled' as const,
    },
    handleInputFocus,
  };
}
