import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

import { isBig } from '@styles/space';
import { NOTCH_BOTTOM_PADDING } from '@styles/sizes';

export const FOOTER_HEIGHT = (64 * (isBig ? 1.2 : 1)) + NOTCH_BOTTOM_PADDING;

export const LOW_MEMORY_DEVICE = (
  Platform.OS === 'android' &&
  parseInt(DeviceInfo.getSystemVersion().split('.')[0], 10) < 9
);

export function isAndroidVersion(version: number) {
  return Platform.OS === 'android' && parseInt(DeviceInfo.getSystemVersion().split(',')[0], 10) >= version;
}
