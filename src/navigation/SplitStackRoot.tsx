import React, { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CommonActions,
  NavigationContext,
  NavigationProp,
  ParamListBase,
  StackActions,
  useNavigation,
} from '@react-navigation/native';
import { Header } from '@react-navigation/elements';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { StyleSheet, View } from 'react-native';

import StyleContext from '@styles/StyleContext';
import SplitPaneLayout, { computeSplitLayout, SplitFullWidthContext } from '@components/core/SplitPaneLayout';

type Navigation = NavigationProp<ParamListBase>;

interface SplitRoute {
  name: string;
  params?: object;
}

/** Header options that list screens set on themselves via `navigation.setOptions`. */
type ListHeaderOptions = Pick<NativeStackNavigationOptions, 'title' | 'headerLeft' | 'headerRight'>;

export const SPLIT_EMPTY_ROUTE = 'Split.Empty';

/**
 * The placeholder screen at the bottom of the detail stack hands its
 * navigation to the split root through this. It is never removed, so its
 * navigation stays valid for driving the detail stack.
 */
export const SplitDetailContext = React.createContext<((navigation: Navigation) => void) | undefined>(undefined);

interface PendingTransfer {
  routes: SplitRoute[];
  /** Where the screens are now, so they can be closed there once moved. */
  from: 'tab' | 'root';
}

interface Props {
  /** The tab's root list screen, e.g. the deck list. */
  List: React.ComponentType;
  title: string;
  headerStyle?: NativeStackNavigationOptions['headerStyle'];
  headerTitleStyle?: NativeStackNavigationOptions['headerTitleStyle'];
  /** The stack navigator hosted in the detail pane, starting at SPLIT_EMPTY_ROUTE. */
  DetailNavigator: React.ComponentType;
}

const ROOT_TABS_ROUTE = 'Tabs';

function stackRoutes(routes: readonly { name: string; params?: object }[]): SplitRoute[] {
  return routes
    .filter(route => route.name !== SPLIT_EMPTY_ROUTE)
    .map(({ name, params }) => ({ name, params }));
}

/**
 * When unfolding: the screens open on top of this tab, which should move
 * into the detail pane. Those are either pushed onto this tab's stack, or,
 * for deck screens, on the root stack above the tabs (only taken by the tab
 * that is currently selected).
 */
function findScreensForDetailPane(navigation: Navigation): PendingTransfer | null {
  const tabStackRoutes = stackRoutes(navigation.getState().routes.slice(1));
  if (tabStackRoutes.length) {
    return { routes: tabStackRoutes, from: 'tab' };
  }
  const tabs = navigation.getParent();
  const root = tabs?.getParent();
  if (!tabs || !root) {
    return null;
  }
  const tabsState = tabs.getState();
  const isSelectedTab = tabsState.routes[tabsState.index]?.state?.key === navigation.getState().key;
  const rootState = root.getState();
  const tabsIndex = rootState.routes.findIndex(route => route.name === ROOT_TABS_ROUTE);
  const rootRoutes = tabsIndex === -1 ? [] : stackRoutes(rootState.routes.slice(tabsIndex + 1));
  return isSelectedTab && rootRoutes.length ? { routes: rootRoutes, from: 'root' } : null;
}

/**
 * Root screen of a tab that becomes a list/detail split on wide windows.
 *
 * - Narrow windows: renders `List` as-is; everything it opens is pushed onto
 *   the tab's stack like before.
 * - Wide windows: `List` gets the left pane with its own header, and the
 *   detail pane hosts a separate stack. Screens the list opens replace the
 *   detail stack; screens opened from the detail pane push within it.
 *
 * Folding or unfolding a device moves the open screens between the tab stack
 * and the detail pane, so the user stays where they were.
 */
export default function SplitStackRoot({ List, title, headerStyle, headerTitleStyle, DetailNavigator }: Props) {
  const navigation = useNavigation<Navigation>();
  const { width } = useContext(StyleContext);
  // Number of focused detail screens asking for the full width (see useSplitFullWidth).
  const [fullWidthRequests, setFullWidthRequests] = useState(0);
  const requestFullWidth = useCallback((delta: 1 | -1) => {
    setFullWidthRequests(count => Math.max(0, count + delta));
  }, []);
  const layout = useMemo(() => computeSplitLayout(width, fullWidthRequests > 0), [width, fullWidthRequests]);
  const detailNavigation = useRef<Navigation | null>(null);
  const [listOptions, setListOptions] = useState<ListHeaderOptions>({});

  // Screens to carry over when the layout switches (see effects below).
  const toTabStack = useRef<SplitRoute[]>([]);
  const toDetailPane = useRef<PendingTransfer | null>(null);
  const wasSplit = useRef(layout.split);
  if (wasSplit.current !== layout.split) {
    if (wasSplit.current) {
      // Folding: the detail stack is still mounted during this render, so grab its screens.
      const detailState = detailNavigation.current?.getState();
      toTabStack.current = detailState ? stackRoutes(detailState.routes) : [];
      detailNavigation.current = null;
    } else {
      toDetailPane.current = findScreensForDetailPane(navigation);
    }
    wasSplit.current = layout.split;
  }

  useLayoutEffect(() => {
    // In split mode the list draws its own header in the left pane.
    navigation.setOptions({ headerShown: !layout.split });
  }, [navigation, layout.split]);

  useLayoutEffect(() => {
    if (!layout.split && toTabStack.current.length) {
      const routes = toTabStack.current;
      toTabStack.current = [];
      routes.forEach(route => navigation.dispatch(StackActions.push(route.name, route.params)));
    }
  }, [navigation, layout.split]);

  const showInDetail = useCallback((routes: SplitRoute[]): boolean => {
    const detail = detailNavigation.current;
    if (!detail || !routes.length) {
      return false;
    }
    const routeNames = detail.getState().routeNames;
    if (!routes.every(route => routeNames.includes(route.name))) {
      return false;
    }
    // `detail` may belong to a screen that was just replaced, so target the
    // detail navigator explicitly rather than relying on the source screen.
    // The placeholder stays at the bottom, so closing or going back from the
    // first detail screen returns to it instead of leaving the tab.
    const stack: SplitRoute[] = [{ name: SPLIT_EMPTY_ROUTE }, ...routes];
    detail.dispatch({
      ...CommonActions.reset({ index: stack.length - 1, routes: stack }),
      target: detail.getState().key,
    });
    return true;
  }, []);

  const onDetailNavigation = useCallback((detail: Navigation) => {
    detailNavigation.current = detail;
    const pending = toDetailPane.current;
    toDetailPane.current = null;
    if (!pending) {
      return;
    }
    // A reset sent while the detail stack is still mounting gets dropped, so wait a frame.
    requestAnimationFrame(() => {
      if (!showInDetail(pending.routes)) {
        return;
      }
      // Now shown in the pane: close the full-screen copies.
      if (pending.from === 'tab') {
        navigation.dispatch(StackActions.popToTop());
      } else {
        const root = navigation.getParent()?.getParent();
        root?.dispatch({ ...StackActions.popTo(ROOT_TABS_ROUTE), target: root.getState().key });
      }
    });
  }, [navigation, showInDetail]);

  // What the list sees as `navigation` in split mode: screens it opens go to
  // the detail pane when that pane can host them (anything else, like
  // full-screen dialogs, still goes through the normal navigator), and its
  // header options go to the left pane's header.
  const listNavigation = useMemo((): Navigation => {
    const navigate = (nameOrRoute: string | SplitRoute, params?: object) => {
      const route = typeof nameOrRoute === 'string' ? { name: nameOrRoute, params } : nameOrRoute;
      if (!showInDetail([route])) {
        navigation.dispatch(CommonActions.navigate(route));
      }
    };
    const setOptions = (options: Partial<ListHeaderOptions>) => {
      setListOptions(current => ({ ...current, ...options }));
    };
    return {
      ...navigation,
      navigate: navigate as Navigation['navigate'],
      setOptions: setOptions as Navigation['setOptions'],
    };
  }, [navigation, showInDetail]);

  if (!layout.split) {
    return <List />;
  }
  const headerTitle = typeof listOptions.title === 'string' ? listOptions.title : title;
  return (
    <SplitPaneLayout
      layout={layout}
      list={(
        <View style={styles.pane}>
          <Header
            title={headerTitle}
            headerTitleAlign="left"
            headerLeft={listOptions.headerLeft}
            headerRight={listOptions.headerRight}
            headerStyle={headerStyle}
            headerTitleStyle={headerTitleStyle}
          />
          { /* Clip so list chrome that slides in from above (search options) stays under the header. */ }
          <View style={styles.listBody}>
            <NavigationContext.Provider value={listNavigation}>
              <List />
            </NavigationContext.Provider>
          </View>
        </View>
      )}
      detail={(
        <SplitDetailContext.Provider value={onDetailNavigation}>
          <SplitFullWidthContext.Provider value={requestFullWidth}>
            <DetailNavigator />
          </SplitFullWidthContext.Provider>
        </SplitDetailContext.Provider>
      )}
    />
  );
}

const styles = StyleSheet.create({
  pane: {
    flex: 1,
  },
  listBody: {
    flex: 1,
    overflow: 'hidden',
  },
});
