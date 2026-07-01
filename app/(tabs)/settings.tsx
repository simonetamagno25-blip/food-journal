import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { toCsv, toJson } from '../../src/domain/export';
import { parseBackup } from '../../src/domain/import';
import { Lang } from '../../src/i18n/strings';
import { useI18n } from '../../src/i18n/I18nContext';
import { loadBackup, restoreBackup } from '../../src/repositories/backup';
import { ThemeMode } from '../../src/theme/themes';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button, Segmented } from '../../src/ui/Controls';

export default function Settings() {
  const { palette, mode, setMode } = useTheme();
  const { t, lang, setLang } = useI18n();

  const stamp = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');

  const exportFile = async (kind: 'json' | 'csv') => {
    const backup = await loadBackup();
    const content = kind === 'json' ? toJson(backup) : toCsv(backup);
    const uri = `${FileSystem.cacheDirectory}foodjournal-${stamp()}.${kind}`;
    await FileSystem.writeAsStringAsync(uri, content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: kind === 'json' ? 'application/json' : 'text/csv',
      });
    }
  };

  const importJson = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.length) return;
    let backup;
    try {
      const text = await FileSystem.readAsStringAsync(res.assets[0].uri);
      backup = parseBackup(text);
    } catch {
      Alert.alert(t('importJson'), t('importError'));
      return;
    }
    Alert.alert(t('importJson'), t('importConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('save'),
        onPress: async () => {
          await restoreBackup(backup);
          Alert.alert(t('importJson'), t('importDone'));
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.section, { color: palette.textMuted }]}>{t('theme')}</Text>
      <Segmented<ThemeMode>
        options={['dark', 'light']}
        value={mode}
        onChange={setMode}
        labelOf={(m) => (m === 'dark' ? t('dark') : t('light'))}
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('language')}
      </Text>
      <Segmented<Lang>
        options={['it', 'en']}
        value={lang}
        onChange={setLang}
        labelOf={(l) => (l === 'it' ? 'Italiano' : 'English')}
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('dataManagement')}
      </Text>
      <View style={{ gap: 10 }}>
        <Button title={t('exportJson')} onPress={() => exportFile('json')} />
        <Button title={t('exportCsv')} onPress={() => exportFile('csv')} />
        <Button title={t('importJson')} variant="ghost" onPress={importJson} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  section: { fontSize: 14, fontWeight: '700', marginTop: 22, marginBottom: 10 },
});
