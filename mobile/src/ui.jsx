import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from './theme.js';

export function Screen({ children, scroll = true, style }) {
  const content = <View style={[styles.screen, style]}>{children}</View>;
  return scroll ? <ScrollView style={styles.root} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{content}</ScrollView> : <View style={styles.root}>{content}</View>;
}
export function Brand({ compact = false }) {
  return <View style={styles.brand}><Image source={require("../assets/folded-chit.png")} style={styles.brandMark}/><Text style={styles.brandText}>apni{!compact && '\ncommittee'}</Text></View>;
}
export function Button({ children, onPress, kind = 'primary', disabled = false, style }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, styles[`button_${kind}`], disabled && styles.disabled, pressed && !disabled && styles.pressed, style]}><Text style={[styles.buttonText, styles[`buttonText_${kind}`]]}>{children}</Text></Pressable>;
}
export function Field({ label, value, onChangeText, placeholder, keyboardType, secureTextEntry, editable = true, maxLength, autoCapitalize = 'sentences' }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={theme.muted} keyboardType={keyboardType} secureTextEntry={secureTextEntry} editable={editable} maxLength={maxLength} autoCapitalize={autoCapitalize} style={[styles.input, !editable && styles.disabled]}/></View>;
}
export function Notice({ children, error = false }) { return <View style={[styles.notice, error && styles.noticeError]}><Text style={[styles.noticeText, error && styles.noticeTextError]}>{children}</Text></View>; }
export function Card({ children, style }) { return <View style={[styles.card, style]}>{children}</View>; }
export function Heading({ title, detail, action }) { return <View style={styles.heading}><View style={styles.headingCopy}><Text style={styles.h2}>{title}</Text>{detail && <Text style={styles.detail}>{detail}</Text>}</View>{action}</View>; }
export function Loading({ label = 'Opening your committee book…' }) { return <View style={styles.loading}><ActivityIndicator color={theme.teal} size="large"/><Text style={styles.detail}>{label}</Text></View>; }
export function Sheet({ visible, title, onClose, children }) { return <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet"><Screen><View style={styles.sheetTop}><Text style={styles.h2}>{title}</Text><Button kind="text" onPress={onClose}>Close</Button></View>{children}</Screen></Modal>; }
export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.paper }, scroll: { flexGrow: 1 }, screen: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 36, gap: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 }, brandMark: { width: 34, height: 34, borderRadius: 7 }, brandText: { color: theme.teal, fontSize: 18, lineHeight: 17, fontWeight: '900' },
  button: { minHeight: 46, paddingHorizontal: 16, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, button_primary: { backgroundColor: theme.teal }, button_secondary: { backgroundColor: theme.white, borderWidth: 1, borderColor: theme.teal }, button_text: { backgroundColor: theme.clear, minHeight: 36, paddingHorizontal: 6 }, button_danger: { backgroundColor: theme.error }, buttonText: { fontSize: 15, fontWeight: '800' }, buttonText_primary: { color: theme.white }, buttonText_secondary: { color: theme.teal }, buttonText_text: { color: theme.teal }, buttonText_danger: { color: theme.white }, disabled: { opacity: 0.48 }, pressed: { transform: [{ scale: 0.98 }] },
  field: { gap: 7 }, label: { color: theme.inkSoft, fontSize: 14, fontWeight: '700' }, input: { height: 48, borderWidth: 1, borderColor: theme.rule, borderRadius: 9, paddingHorizontal: 13, color: theme.ink, backgroundColor: theme.white, fontSize: 16 },
  notice: { backgroundColor: theme.tealSoft, borderRadius: 9, padding: 13 }, noticeError: { backgroundColor: theme.errorSoft }, noticeText: { color: theme.teal, fontSize: 14, lineHeight: 20 }, noticeTextError: { color: theme.error }, card: { backgroundColor: theme.white, borderRadius: 16, padding: 16, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, headingCopy: { flex: 1, gap: 3 }, h2: { color: theme.ink, fontSize: 22, fontWeight: '900' }, detail: { color: theme.muted, fontSize: 14, lineHeight: 20 }, loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 32 }, sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});
