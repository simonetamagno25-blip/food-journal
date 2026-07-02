// Offline receipt OCR via ML Kit. The native module is only available in a
// standalone/dev build (not in Expo Go), so every call is guarded.
import * as ImagePicker from 'expo-image-picker';

/** Camera shot of the receipt; falls back to the photo library. */
export async function pickReceiptImage(): Promise<string | null> {
  const camPerm = await ImagePicker.requestCameraPermissionsAsync();
  const res = camPerm.granted
    ? await ImagePicker.launchCameraAsync({ quality: 0.9 })
    : await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
  if (res.canceled || !res.assets?.length) return null;
  return res.assets[0].uri;
}

/**
 * Run on-device OCR on an image.
 * Returns the recognized text, or null when OCR is unavailable (Expo Go).
 */
export async function recognizeTextFromImage(
  uri: string
): Promise<string | null> {
  try {
    const TextRecognition =
      require('@react-native-ml-kit/text-recognition').default;
    const result = await TextRecognition.recognize(uri);
    return result?.text ?? '';
  } catch {
    return null;
  }
}
