import React, { useContext, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { t } from 'ttag';

import StyleContext from '@styles/StyleContext';
import space from '@styles/space';
import { SplitDetailContext } from './SplitStackRoot';

/**
 * Bottom of a split view's detail stack: shown before anything is selected
 * in the list, and registers the detail stack with its split root.
 */
export default function SplitEmptyView() {
  const { backgroundStyle, colors, typography } = useContext(StyleContext);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const registerDetailNavigation = useContext(SplitDetailContext);
  useEffect(() => {
    registerDetailNavigation?.(navigation);
  }, [navigation, registerDetailNavigation]);
  return (
    <View style={[styles.container, backgroundStyle, space.paddingM]}>
      <Text style={[typography.large, typography.center, { color: colors.M }]}>
        { t`Pick something from the list to see it here.` }
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
