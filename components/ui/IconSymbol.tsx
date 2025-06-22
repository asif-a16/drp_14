// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

// Define our custom set of icons that we use in the app
const MAPPING = {
  'house.fill': 'home',
  'flame.fill': 'whatshot',
  'clock.fill': 'history',
  'chart.bar.fill': 'bar-chart',
  'chart.line.uptrend.xyaxis': 'show-chart',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'chevron.down': 'expand-more',
  'chevron.up': 'expand-less',
  'square.and.arrow.down': 'file-download',
  'xmark': 'close',
  'rectangle.portrait.and.arrow.right': 'exit-to-app',
  'arrow.left': 'arrow-back',
  'person.2.fill': 'group',
  'heart.fill': 'favorite',
  'circle.fill': 'radio-button-checked',
  'circle': 'radio-button-unchecked',
  'circle.circle.fill': 'check-circle',
  'circle.circle': 'check-circle-outline',
  'circle.circle.circle.fill': 'radio-button-checked',
  'circle.circle.circle': 'radio-button-unchecked',
  'info.circle': 'info',
  '1.square.fill': 'looks-one',
  '2.square.fill': 'looks-two',
  '3.square.fill': 'looks-3',
  '4.square.fill': 'looks-4',
  'cog': 'settings',
  'person': 'person',
} as const;

type IconSymbolName = keyof typeof MAPPING;
type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
