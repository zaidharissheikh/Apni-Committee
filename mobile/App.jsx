import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, AppState, BackHandler, Linking, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { notificationRequest } from './src/notifications.js';
import { WebView } from 'react-native-webview';

function siteAddress() {
  try {
    const url = new URL(process.env.EXPO_PUBLIC_WEB_URL || process.env.EXPO_PUBLIC_API_URL);
    if (url.protocol !== 'https:' && !(__DEV__ && url.protocol === 'http:')) return null;
    return url.origin;
  } catch { return null; }
}

const site = siteAddress();
function inviteAddress(link) {
  const match = /^apnicommittee:\/\/join\/([a-zA-Z0-9_-]+)\/?$/.exec(link || '');
  return site && match ? site + '/#join=' + match[1] : null;
}

function Committee() {
  const browser = useRef(null);
  const canGoBack = useRef(false);
  const [address, setAddress] = useState(site);
  const [failure, setFailure] = useState(false);
  const [attempt, setAttempt] = useState(0);
  function retry() {
    setFailure(false);
    setAttempt(value => value + 1);
  }
  useEffect(() => {
    let active = true;
    let received = false;
    const links = Linking.addEventListener('url', ({ url }) => {
      const target = inviteAddress(url);
      if (target) {
        received = true;
        setFailure(false);
        setAddress(target);
      }
    });
    Linking.getInitialURL().catch(() => null).then(link => {
      if (active && !received) setAddress(inviteAddress(link) || site);
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!browser.current || !canGoBack.current) return false;
      browser.current.goBack();
      return true;
    });
    const focus = AppState.addEventListener('change', state => {
      if (state === 'active') browser.current?.injectJavaScript("window.dispatchEvent(new Event('focus')); true;");
    });
    return () => { active = false; links.remove(); back.remove(); focus.remove(); };
  }, []);
  return <SafeAreaView style={styles.screen}>
    <StatusBar barStyle="dark-content" />
    {!site || failure ? <View style={styles.center}>
      <Image source={require("./assets/folded-chit.png")} style={{ width: 60, height: 60, borderRadius: 12, marginBottom: 12 }} />
      <Text accessibilityRole="header" style={styles.title}>Apni Committee</Text>
      <Text selectable style={styles.message}>{site ? `Couldn’t load ${site}.\n${failure}` : 'Configure EXPO_PUBLIC_WEB_URL with your committee website address.'}</Text>
      {site && <Pressable accessibilityRole="button" onPress={retry} style={styles.button}><Text style={styles.buttonText}>Try again</Text></Pressable>}
    </View> : address ? <WebView key={attempt} ref={browser} source={{ uri: address }}
      onMessage={event => notificationRequest(event, site, browser)}
      originWhitelist={['*']} setSupportMultipleWindows={false} allowFileAccess={false}
      onShouldStartLoadWithRequest={({ url }) => {
        try { return new URL(url).origin === site; } catch { return false; }
      }}
      onNavigationStateChange={state => { canGoBack.current = state.canGoBack; }}
      onError={({ nativeEvent }) => setFailure(nativeEvent.description || 'Check the connection and try again.')}
      onHttpError={({ nativeEvent }) => { if (nativeEvent.url.split('#')[0] === address.split('#')[0].replace(/\/?$/, '/')) setFailure(`The server returned HTTP ${nativeEvent.statusCode}.`); }}
      onRenderProcessGone={() => setFailure('The web view closed unexpectedly.')} onContentProcessDidTerminate={() => setFailure('The web view closed unexpectedly.')}
      startInLoadingState renderLoading={() => <View style={[StyleSheet.absoluteFill, styles.center]}><ActivityIndicator color="#145f53" /></View>}
    /> : <ActivityIndicator color="#145f53" />}
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><Committee /></SafeAreaProvider>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#faf7ef' },
  center: { flex: 1, backgroundColor: '#faf7ef', justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 26, fontWeight: '700', color: '#145f53' },
  message: { marginVertical: 16, textAlign: 'center', color: '#303b36' },
  button: { backgroundColor: '#145f53', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  buttonText: { color: 'white', fontWeight: '700' }
});
