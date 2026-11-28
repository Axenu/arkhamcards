import React from 'react';

import { ListCard } from '@data/types/ListCard';

/**
 * Lets a parent intercept card presses in card lists. Used by split views to
 * show the pressed card in the detail pane instead of pushing a new screen.
 */
export interface CardPressOverride {
  onCardPress: (card: ListCard) => void;
  selectedCode?: string;
}

const CardPressOverrideContext = React.createContext<CardPressOverride | undefined>(undefined);

export default CardPressOverrideContext;
