import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { saveMediaFile } from './files';

function extFromUri(uri: string, fallback: string): string {
  const m = uri.split('?')[0].match(/\.([a-zA-Z0-9]+)$/);
  return m ? m[1] : fallback;
}

/** Pick an image from the library and store it locally. Returns stored path or null. */
export async function pickImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
  });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  return saveMediaFile(asset.uri, extFromUri(asset.uri, 'jpg'));
}

/** Take a photo with the camera and store it locally. Returns stored path or null. */
export async function takePhoto(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  return saveMediaFile(asset.uri, extFromUri(asset.uri, 'jpg'));
}

/** Pick a PDF document and store it locally. Returns stored path or null. */
export async function pickPdf(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  return saveMediaFile(asset.uri, extFromUri(asset.name || asset.uri, 'pdf'));
}
