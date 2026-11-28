import React, { useCallback, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import StyleContext from '@styles/StyleContext';

/**
 * Windows at least this wide (in points) show list + detail side by side.
 *
 * This kicks in on the iPhone Duo's unfolded display in landscape (890pt),
 * iPads, and large Android foldables, but not on the Duo's outer display
 * (466pt) or the unfolded display held in portrait (626pt), where a single
 * column reads better.
 */
export const SPLIT_VIEW_MIN_WIDTH = 700;
const LIST_MIN_WIDTH = 320;
const LIST_MAX_WIDTH = 440;
const LIST_FRACTION = 0.4;

export interface SplitLayout {
  split: boolean;
  /** The list is hidden (but kept mounted) so the detail pane gets the whole width. */
  listHidden: boolean;
  listWidth: number;
  detailWidth: number;
}

export function computeSplitLayout(width: number, detailFullWidth = false): SplitLayout {
  if (width < SPLIT_VIEW_MIN_WIDTH) {
    return { split: false, listHidden: false, listWidth: width, detailWidth: width };
  }
  const listWidth = Math.round(
    Math.min(LIST_MAX_WIDTH, Math.max(LIST_MIN_WIDTH, width * LIST_FRACTION))
  );
  if (detailFullWidth) {
    return { split: true, listHidden: true, listWidth, detailWidth: width };
  }
  return {
    split: true,
    listHidden: false,
    listWidth,
    detailWidth: width - listWidth - StyleSheet.hairlineWidth,
  };
}

/**
 * Whether the current window is wide enough for a list/detail split.
 * Re-evaluates when the window resizes, e.g. when a foldable is opened or closed.
 */
export function useSplitLayout(): SplitLayout {
  const { width } = useContext(StyleContext);
  return useMemo(() => computeSplitLayout(width), [width]);
}

/**
 * Lets a detail screen ask its split view to hide the list while the screen
 * is focused. The argument is +1 to ask, -1 to withdraw.
 */
export const SplitFullWidthContext = React.createContext<((delta: 1 | -1) => void) | undefined>(undefined);

/**
 * For detail screens that make good use of the whole window (e.g. the chaos
 * bag with its odds calculator alongside): while focused, the split view's
 * list is hidden and this screen gets the full width. No effect elsewhere.
 */
export function useSplitFullWidth() {
  const request = useContext(SplitFullWidthContext);
  useFocusEffect(useCallback(() => {
    if (!request) {
      return undefined;
    }
    request(1);
    return () => request(-1);
  }, [request]));
}

/**
 * Re-exposes StyleContext with the width of a pane, so components that size
 * themselves from `StyleContext.width` lay out to the pane, not the window.
 */
export function PaneWidthProvider({ width, children }: { width: number; children: React.ReactNode }) {
  const context = useContext(StyleContext);
  const value = useMemo(() => ({ ...context, width }), [context, width]);
  return (
    <StyleContext.Provider value={value}>
      { children }
    </StyleContext.Provider>
  );
}

interface Props {
  layout: SplitLayout;
  list: React.ReactNode;
  detail: React.ReactNode;
}

/**
 * Renders `list` and `detail` side by side. Callers should check
 * `layout.split` first and render the plain single-column UI otherwise.
 */
export default function SplitPaneLayout({ layout, list, detail }: Props) {
  const { borderStyle, backgroundStyle } = useContext(StyleContext);
  const { listHidden } = layout;
  return (
    <View style={[styles.row, backgroundStyle]}>
      { /* Hidden lists stay mounted so they keep their scroll position. */ }
      <View style={listHidden ? styles.hiddenList : { width: layout.listWidth }}>
        { /* Inner view keeps the list's normal width so it doesn't re-layout while hidden. */ }
        <View style={[styles.listInner, { width: layout.listWidth }]}>
          <PaneWidthProvider width={layout.listWidth}>
            { list }
          </PaneWidthProvider>
        </View>
      </View>
      { !listHidden && <View style={[styles.divider, borderStyle]} /> }
      <View style={[styles.detail, { width: layout.detailWidth }]}>
        <PaneWidthProvider width={layout.detailWidth}>
          { detail }
        </PaneWidthProvider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  listInner: {
    flex: 1,
  },
  hiddenList: {
    width: 0,
    overflow: 'hidden',
  },
  divider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
  detail: {
    flex: 1,
  },
});
