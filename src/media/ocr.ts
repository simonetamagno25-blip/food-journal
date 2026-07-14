// Offline receipt OCR via ML Kit. The native module is only available in a
// standalone/dev build (not in Expo Go), so every call is guarded.
import * as ImagePicker from 'expo-image-picker';

/**
 * Pick a receipt image. With `source: 'library'` it opens the photo gallery;
 * otherwise it uses the camera (falling back to the library if the camera
 * permission is denied).
 */
export async function pickReceiptImage(
  source: 'camera' | 'library' = 'camera'
): Promise<string | null> {
  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return null;
    return ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
  };

  let res;
  if (source === 'library') {
    res = await pickFromLibrary();
  } else {
    const camPerm = await ImagePicker.requestCameraPermissionsAsync();
    res = camPerm.granted
      ? await ImagePicker.launchCameraAsync({ quality: 0.9 })
      : await pickFromLibrary();
  }
  if (!res || res.canceled || !res.assets?.length) return null;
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
