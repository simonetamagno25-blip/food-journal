import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { localYMD } from '../../src/domain/dates';
import { extractReceiptTotal } from '../../src/domain/receipt';
import { useI18n } from '../../src/i18n/I18nContext';
import { usePrefs } from '../../src/prefs/PrefsContext';
import { pickReceiptImage, recognizeTextFromImage } from '../../src/media/ocr';
import { getPlace } from '../../src/repositories/places';
import { addVisit } from '../../src/repositories/visits';
import { useTheme } from '../../src/theme/ThemeContext';
import { Button, Field } from '../../src/ui/Controls';
import { DateField } from '../../src/ui/DateField';
import { RatingSlider } from '../../src/ui/RatingSlider';

export default function VisitEdit() {
  const { palette } = useTheme();
  const { t } = useI18n();
  const { currency } = usePrefs();
  const router = useRouter();
  const params = useLocalSearchParams<{ placeId: string }>();
  const placeId = Number(params.placeId);

  const today = localYMD(new Date());
  const [date, setDate] = useState(today);
  const [rating, setRating] = useState<number>(8);
  const [spend, setSpend] = useState('');
  const [notes, setNotes] = useState('');
  const [placeCurrency, setPlaceCurrency] = useState<string>(currency);

  useEffect(() => {
    getPlace(placeId).then((p) => {
      if (p?.currency) setPlaceCurrency(p.currency);
    });
  }, [placeId]);

  const scanReceipt = async () => {
    const uri = await pickReceiptImage();
    if (!uri) return;
    const text = await recognizeTextFromImage(uri);
    if (text == null) {
      Alert.alert(t('readReceipt'), t('receiptUnavailable'));
      return;
    }
    const total = extractReceiptTotal(text);
    if (total == null) {
      Alert.alert(t('readReceipt'), t('receiptNoTotal'));
      return;
    }
    setSpend(String(total));
  };

  const save = async () => {
    const spendNum = spend.trim() ? Number(spend.replace(',', '.')) : null;
    await addVisit({
      placeId,
      date: date.trim() || today,
      rating,
      spend: spendNum != null && !isNaN(spendNum) ? spendNum : null,
      notes: notes.trim() || null,
    });
    router.back();
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: t('addVisit') }} />

      <DateField label={t('date')} value={date} onChange={setDate} />

      <Text style={[styles.label, { color: palette.textMuted }]}>{t('rating')}</Text>
      <RatingSlider value={rating} onChange={setRating} />
      <View style={{ height: 14 }} />

      <Field
        label={t('spend')}
        value={spend}
        onChangeText={setSpend}
        keyboardType="numeric"
        placeholder={placeCurrency}
      />
      <Button title={`🧾 ${t('readReceipt')}`} variant="ghost" onPress={scanReceipt} />
      <View style={{ height: 14 }} />
      <Field label={t('notes')} value={notes} onChangeText={setNotes} multiline />

      <View style={{ height: 10 }} />
      <Button title={t('save')} onPress={save} />
      <View style={{ height: 8 }} />
      <Button title={t('cancel')} variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
});
