import React, { useContext, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { t } from 'ttag';

import { BROWSE_CARDS } from '@actions/types';
import CardSearchComponent from './CardSearchComponent';
import CardPressOverrideContext, { CardPressOverride } from './CardPressOverrideContext';
import withFetchCardsGate from '@components/card/withFetchCardsGate';
import SplitPaneLayout, { useSplitLayout } from '@components/core/SplitPaneLayout';
import { CardDetailPane } from '@components/card/CardDetailView';
import { ListCard } from '@data/types/ListCard';
import StyleContext from '@styles/StyleContext';
import space from '@styles/space';

function BrowseCardsView() {
  const layout = useSplitLayout();
  const { typography } = useContext(StyleContext);
  const [selectedCard, setSelectedCard] = useState<ListCard | undefined>();
  const cardPressOverride: CardPressOverride = useMemo(() => ({
    onCardPress: setSelectedCard,
    selectedCode: selectedCard?.code,
  }), [selectedCard]);

  const search = (
    <CardSearchComponent
      mythosToggle
      filterId={BROWSE_CARDS}
      screenType="browse"
    />
  );
  if (!layout.split) {
    // Phones, folded foldables and narrow windows: the list pushes card screens.
    return search;
  }
  return (
    <SplitPaneLayout
      layout={layout}
      list={(
        <CardPressOverrideContext.Provider value={cardPressOverride}>
          { search }
        </CardPressOverrideContext.Provider>
      )}
      detail={selectedCard ? (
        <CardDetailPane
          id={selectedCard.code}
          pack_code={selectedCard.pack_code}
        />
      ) : (
        <View style={[styles.placeholder, space.paddingM]}>
          <Text style={[typography.large, typography.center]}>
            { t`Select a card to see its details.` }
          </Text>
        </View>
      )}
    />
  );
}

export default withFetchCardsGate(
  BrowseCardsView,
  { promptForUpdate: true }
);

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
