import React, { useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import StyleContext from '@styles/StyleContext';
import { PaneWidthProvider } from '@components/core/SplitPaneLayout';

/**
 * Chaos bag screens at least this wide show the odds calculator next to the
 * bag instead of behind a button, e.g. the iPhone Duo unfolded in landscape
 * (890pt) or an iPad.
 */
const SIDE_BY_SIDE_MIN_WIDTH = 700;

export function useChaosBagWithOdds(): boolean {
  const { width } = useContext(StyleContext);
  return width >= SIDE_BY_SIDE_MIN_WIDTH;
}

interface Props {
  bag: React.ReactNode;
  odds: React.ReactNode;
}

/** The chaos bag on the left and the odds calculator on the right, each half the width. */
export default function ChaosBagWithOddsLayout({ bag, odds }: Props) {
  const { width, borderStyle } = useContext(StyleContext);
  const bagWidth = Math.floor(width / 2);
  const oddsWidth = width - bagWidth - StyleSheet.hairlineWidth;
  return (
    <View style={styles.row}>
      <View style={{ width: bagWidth }}>
        <PaneWidthProvider width={bagWidth}>
          { bag }
        </PaneWidthProvider>
      </View>
      <View style={[styles.divider, borderStyle]} />
      <View style={{ width: oddsWidth }}>
        <PaneWidthProvider width={oddsWidth}>
          { odds }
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
  divider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
});
