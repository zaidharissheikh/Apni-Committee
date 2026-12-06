import Constants from 'expo-constants';
import { Platform } from 'react-native';

const notifications = Constants.executionEnvironment === 'storeClient' ? null : require('expo-notifications');
notifications?.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
});

export async function notificationRequest(event, site, browser) {
  let request;
  try {
    if (new URL(event.nativeEvent.url).origin !== site) return;
    request = JSON.parse(event.nativeEvent.data);
  } catch { return; }
  if (request?.type !== 'committee-notifications' || typeof request.userId !== 'string') return;
  const result = { userId: request.userId };
  try {
    if (!notifications) throw Error('Open the installed Committee build to enable push notifications.');
    const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) throw Error('This build needs an Expo project ID to enable push notifications.');
    if (Platform.OS === 'android') await notifications.setNotificationChannelAsync('committee', {
      name: 'Committee reminders', importance: notifications.AndroidImportance.DEFAULT
    });
    let permission = await notifications.getPermissionsAsync();
    if (!permission.granted && request.prompt === true && permission.canAskAgain)
      permission = await notifications.requestPermissionsAsync();
    if (permission.granted) result.token = (await notifications.getExpoPushTokenAsync({ projectId })).data;
    else if (request.prompt) result.message = 'Allow notifications in your phone settings to receive reminders.';
  } catch (error) {
    if (request.prompt) result.message = error.message || 'Could not enable notifications. Try again.';
  }
  browser.current?.injectJavaScript(`if(location.origin === ${JSON.stringify(site)}) window.dispatchEvent(new CustomEvent('committee-notifications', {detail:${JSON.stringify(result)}})); true;`);
}
