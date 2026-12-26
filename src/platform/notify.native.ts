import * as N from 'expo-notifications';
import { Platform, Vibration } from 'react-native';

N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

let ready = false;
export async function prepareAlerts() {
  if (ready) return;
  try {
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('timers', { name: 'Temporizadores', importance: N.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 400, 200, 400] });
    ready = (await N.requestPermissionsAsync()).granted;
  } catch {}
}
/** Aviso do sistema: toca mesmo com a app fechada ou o ecrã bloqueado. */
export async function scheduleAlert(title: string, body: string, seconds: number): Promise<string | null> {
  if (!ready) return null;
  try {
    return await N.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)), channelId: 'timers' },
    });
  } catch { return null; }
}
export async function cancelAlert(id: string | null) { if (id) try { await N.cancelScheduledNotificationAsync(id); } catch {} }
export function ring() { Vibration.vibrate([0, 400, 200, 400, 200, 400]); }
