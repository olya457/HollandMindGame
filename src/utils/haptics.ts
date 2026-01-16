import { Platform, Vibration } from 'react-native';

export function vibrateWrong(enabled: boolean) {
  if (!enabled) return;

  if (Platform.OS === 'ios') {
    Vibration.vibrate(60);
  } else {
    Vibration.vibrate([0, 40, 30, 40]);
  }
}
