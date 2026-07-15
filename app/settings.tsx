import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { toCsv, toJson } from '../src/domain/export';
import { parseBackup } from '../src/domain/import';
import { getCategories } from '../src/domain/categories';
import { findOrphanFiles } from '../src/domain/maintenance';
import { parsePlacePackage } from '../src/domain/placePackage';
import {
  deleteAllMediaFiles,
  deleteMediaFile,
  listMediaFiles,
} from '../src/media/files';
import {
  cleanupOrphanMedia,
  listReferencedMediaPaths,
  resetAllData,
  vacuumDatabase,
} from '../src/repositories/maintenance';
import {
  DbDebugInfo,
  getDbDebugInfo,
  seedTestData,
} from '../src/repositories/debug';
import { APP_VERSION } from '../src/version';
import { importPlacePackage } from '../src/repositories/placePackage';
import { usePrefs } from '../src/prefs/PrefsContext';
import {
  CURRENCIES,
  Currency,
  SortOrder,
  StartScreen,
} from '../src/prefs/prefs';
import { useI18n } from '../src/i18n/I18nContext';
import { Lang, LANGUAGES } from '../src/i18n/strings';
import { latestAutoBackup } from '../src/repositories/autoBackup';
import { loadBackup, restoreBackup } from '../src/repositories/backup';
import { useTheme } from '../src/theme/ThemeContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ColorPicker, { HueCircular } from 'reanimated-color-picker';
import { hexToHue, NEUTRAL_HUE, ThemeMode } from '../src/theme/themes';
import { Button, Dropdown, Segmented } from '../src/ui/Controls';

export default function Settings() {
  const { palette, mode, setMode, hue, setHue } = useTheme();
  const { t, lang, setLang } = useI18n();
  const prefs = usePrefs();
  const [dataOpen, setDataOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [versionTaps, setVersionTaps] = useState(0);
  const [debugOpen, setDebugOpen] = useState(false);
  const [dbInfo, setDbInfo] = useState<DbDebugInfo | null>(null);

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);
  const [lastAuto, setLastAuto] = useState<{ uri: string; date: string } | null>(
    null
  );

  useEffect(() => {
    if (dataOpen) latestAutoBackup().then(setLastAuto);
  }, [dataOpen]);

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

  const runCleanup = async () => {
    const removedRows = await cleanupOrphanMedia();
    const [disk, referenced] = await Promise.all([
      listMediaFiles(),
      listReferencedMediaPaths(),
    ]);
    const orphanFiles = findOrphanFiles(disk, referenced);
    for (const f of orphanFiles) await deleteMediaFile(f);
    await vacuumDatabase();
    Alert.alert(
      t('cleanupDone'),
      t('cleanupResult')
        .replace('{rows}', String(removedRows))
        .replace('{files}', String(orphanFiles.length))
    );
  };

  const hardReset = () => {
    Alert.alert(t('hardReset'), t('hardResetConfirm1'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('continueLabel'),
        style: 'destructive',
        onPress: () =>
          Alert.alert(t('hardReset'), t('hardResetConfirm2'), [
            { text: t('cancel'), style: 'cancel' },
            {
              text: t('yesDeleteAll'),
              style: 'destructive',
              onPress: async () => {
                await resetAllData();
                await deleteAllMediaFiles();
                Alert.alert(t('hardReset'), t('hardResetDone'));
              },
            },
          ]),
      },
    ]);
  };

  const onVersionTap = () => {
    const n = versionTaps + 1;
    if (n >= 7) {
      setVersionTaps(0);
      setDebugOpen(true);
      getDbDebugInfo().then(setDbInfo);
    } else {
      setVersionTaps(n);
    }
  };

  const importSharedPlace = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.length) return;
    try {
      const text = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const pkg = parsePlacePackage(text);
      await importPlacePackage(pkg);
      Alert.alert(t('importPlace'), t('importPlaceDone'));
    } catch {
      Alert.alert(t('importPlace'), t('importPlaceError'));
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t('settings') }} />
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

      <Text style={[styles.section, { color: palette.textMuted }]}>{t('appColor')}</Text>
      <Pressable
        onPress={() => setThemeOpen(true)}
        style={[
          styles.dataBtn,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Ionicons name="color-palette-outline" size={20} color={palette.primary} />
        <Text style={{ color: palette.text, fontSize: 15, fontWeight: '600', flex: 1 }}>
          {t('theme')}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
      </Pressable>

      <Modal
        visible={themeOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setThemeOpen(false)}
      >
        {/* Android Modals live in their own native window: gesture-handler
            needs a root view INSIDE the modal or the wheel's pan is ignored. */}
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Pressable style={styles.backdrop} onPress={() => setThemeOpen(false)}>
            <Pressable
              style={[styles.sheet, { backgroundColor: palette.surface }]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.sheetHeader}>
                <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800' }}>
                  {t('theme')}
                </Text>
                <Pressable onPress={() => setThemeOpen(false)}>
                  <Ionicons name="close" size={24} color={palette.textMuted} />
                </Pressable>
              </View>
              <ColorPicker
                value={`hsl(${hue === NEUTRAL_HUE ? 0 : hue}, 100%, 50%)`}
                onChangeJS={(c) => setHue(hexToHue(c.hex))}
                onCompleteJS={(c) => setHue(hexToHue(c.hex))}
                style={styles.wheelWrap}
              >
                <HueCircular
                  thumbSize={28}
                  style={styles.wheel}
                  containerStyle={{ backgroundColor: palette.surface }}
                />
              </ColorPicker>
            </Pressable>
          </Pressable>
        </GestureHandlerRootView>
      </Modal>

      <Text style={[styles.section, { color: palette.textMuted }]}>{t('language')}</Text>
      <Dropdown<Lang>
        value={lang}
        options={LANGUAGES.map((l) => l.code)}
        labelOf={(code) => LANGUAGES.find((l) => l.code === code)?.name ?? code}
        onChange={setLang}
      />

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('preferences')}
      </Text>
      <View style={{ gap: 12 }}>
        <Dropdown<StartScreen>
          label={t('startScreen')}
          value={prefs.startScreen}
          options={['dashboard', 'places']}
          labelOf={(v) => (v === 'dashboard' ? t('dashboard') : t('places'))}
          onChange={(v) => prefs.setPref('startScreen', v)}
        />
        <Dropdown<SortOrder>
          label={t('sortOrder')}
          value={prefs.sortOrder}
          options={['recent', 'rating', 'alpha']}
          labelOf={(v) => t(`sort_${v}`)}
          onChange={(v) => prefs.setPref('sortOrder', v)}
        />
        <Dropdown<Currency>
          label={t('currency')}
          value={prefs.currency}
          options={[...CURRENCIES]}
          labelOf={(v) => v}
          onChange={(v) => prefs.setPref('currency', v)}
        />
        {categories.length > 0 && (
          <Dropdown<string>
            label={t('defaultCategory')}
            value={
              categories.includes(prefs.defaultCategory)
                ? prefs.defaultCategory
                : categories[0]
            }
            options={categories}
            labelOf={(v) => v}
            onChange={(v) => prefs.setPref('defaultCategory', v)}
          />
        )}
        <View style={styles.switchRow}>
          <Text style={{ color: palette.text, fontSize: 15, fontWeight: '600' }}>
            {t('compactList')}
          </Text>
          <Switch
            value={prefs.compactList}
            onValueChange={(v) => prefs.setPref('compactList', v)}
            trackColor={{ true: palette.primary }}
          />
        </View>
      </View>

      <Text style={[styles.section, { color: palette.textMuted }]}>
        {t('dataManagement')}
      </Text>
      <Pressable
        onPress={() => setDataOpen(true)}
        style={[
          styles.dataBtn,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Ionicons name="folder-outline" size={20} color={palette.text} />
        <Text style={{ color: palette.text, fontSize: 15, fontWeight: '600', flex: 1 }}>
          {t('dataManagement')}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
      </Pressable>

      <Pressable onPress={onVersionTap} style={styles.versionRow}>
        <Text style={{ color: palette.textMuted, fontSize: 12 }}>
          Food Journal v{APP_VERSION}
        </Text>
      </Pressable>

      <Modal
        visible={debugOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDebugOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setDebugOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: palette.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800' }}>
                🛠️ {t('debugPanel')}
              </Text>
              <Pressable onPress={() => setDebugOpen(false)}>
                <Ionicons name="close" size={24} color={palette.textMuted} />
              </Pressable>
            </View>
            <View style={{ gap: 10 }}>
              <Button
                title={t('debugSeed')}
                onPress={async () => {
                  await seedTestData(50);
                  setDbInfo(await getDbDebugInfo());
                  Alert.alert(t('debugPanel'), t('debugSeedDone'));
                }}
              />
              <Button
                title={t('debugWipe')}
                variant="danger"
                onPress={async () => {
                  await resetAllData();
                  await deleteAllMediaFiles();
                  setDbInfo(await getDbDebugInfo());
                  Alert.alert(t('debugPanel'), t('debugWipeDone'));
                }}
              />
              <Text style={{ color: palette.textMuted, fontWeight: '700', marginTop: 6 }}>
                {t('debugInfo')}
              </Text>
              <Text style={{ color: palette.text, fontFamily: 'monospace', fontSize: 12 }}>
                {dbInfo
                  ? [
                      `schema v${dbInfo.version} · integrity: ${dbInfo.integrity}`,
                      ...Object.entries(dbInfo.counts).map(
                        ([tbl, n]) => `${tbl}: ${n}`
                      ),
                    ].join('\n')
                  : '…'}
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={dataOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDataOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setDataOpen(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: palette.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <Text style={{ color: palette.text, fontSize: 18, fontWeight: '800' }}>
                {t('dataManagement')}
              </Text>
              <Pressable onPress={() => setDataOpen(false)}>
                <Ionicons name="close" size={24} color={palette.textMuted} />
              </Pressable>
            </View>
            <View style={{ gap: 10 }}>
              <Button title={t('exportJson')} onPress={() => exportFile('json')} />
              <Button title={t('exportCsv')} onPress={() => exportFile('csv')} />
              <Button title={t('importJson')} variant="ghost" onPress={importJson} />
              <Button
                title={t('importPlace')}
                variant="ghost"
                onPress={importSharedPlace}
              />
              <Button title={`🧹 ${t('cleanup')}`} variant="ghost" onPress={runCleanup} />
              <Button title={`🗑️ ${t('hardReset')}`} variant="danger" onPress={hardReset} />
              {lastAuto ? (
                <>
                  <Text
                    style={{
                      color: palette.textMuted,
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    {t('lastAutoBackup')}: {lastAuto.date}
                  </Text>
                  <Button
                    title={t('shareAutoBackup')}
                    variant="ghost"
                    onPress={() =>
                      Sharing.shareAsync(lastAuto.uri, {
                        mimeType: 'application/json',
                      })
                    }
                  />
                </>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  section: { fontSize: 14, fontWeight: '700', marginTop: 22, marginBottom: 10 },
  wheelWrap: { alignItems: 'center', marginBottom: 14 },
  wheel: { width: 230, height: 230 },
  dataBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  versionRow: { alignItems: 'center', marginTop: 28, paddingVertical: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
});
