import {
  Dimensions,
  Platform,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { initialWindowMetrics } from 'react-native-safe-area-context';

export const TINY_PHONE = (Dimensions.get('window').width < 375);
export const CARD_RATIO = 7.0 / 5.0;
export const TAROT_CARD_RATIO = 12 / 7.0;
export const MAX_WIDTH = 768;

// DeviceInfo.hasNotch() relies on a hardcoded model list that doesn't know about
// newer devices (iPhone 16/17, iPhone Duo...), so also treat any device with a
// bottom safe-area inset (home indicator) as needing the extra padding.
export const HAS_NOTCH = DeviceInfo.hasNotch() || (
  Platform.OS === 'ios' && (initialWindowMetrics?.insets.bottom ?? 0) > 0
);
export const NOTCH_BOTTOM_PADDING = HAS_NOTCH ? 20 : 0;
export const HEADER_HEIGHT = Platform.OS === 'ios' ? 64 : 80;
export const TABBAR_HEIGHT = (Platform.OS === 'ios' ? 64 : 80) + NOTCH_BOTTOM_PADDING;
