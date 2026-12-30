import * as Pick from 'expo-document-picker';
import * as Photos from 'expo-image-picker';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { File as LocalFile } from 'expo-file-system';
import { parseText, readExcel, Word } from './import';
export async function choose(json = false) {
  const result = await Pick.getDocumentAsync({
    type:
      Platform.OS === 'web'
        ? '*/*'
        : json
          ? ['application/json', 'text/*', 'application/octet-stream']
          : '*/*',
    copyToCacheDirectory: true,
  });
  if (result.canceled) return;
  const file = result.assets[0];
  if ((file.size || 0) > 15 * 1024 * 1024) throw Error('Please choose a file smaller than 15 MB.');
  return file;
}
export async function textOf(a: Pick.DocumentPickerAsset) {
  return a.file ? a.file.text() : new LocalFile(a.uri).text();
}
export async function readTable(a: Pick.DocumentPickerAsset) {
  if (/\.xlsx$/i.test(a.name))
    return readExcel(
      a.file ? new Uint8Array(await a.file.arrayBuffer()) : await new LocalFile(a.uri).bytes(),
    );
  if (!/\.(csv|tsv|txt)$/i.test(a.name)) throw Error('Choose an XLSX, CSV, TSV or text file.');
  return parseText(await textOf(a));
}
export async function photo(camera: boolean) {
  if (camera && !(await Photos.requestCameraPermissionsAsync()).granted)
    throw Error('Allow camera access in settings or choose a screenshot.');
  const result = await (camera ? Photos.launchCameraAsync : Photos.launchImageLibraryAsync)({
    quality: 1,
    mediaTypes: ['images'],
  });
  return result.assets?.[0].uri;
}
export async function scan(uri: string, page = -1) {
  const reader = requireOptionalNativeModule<{
    read: (uri: string, page: number) => Promise<{ words: Word[]; pages: number }>;
  }>('RosterReader');
  if (!reader)
    throw Error('Photo and PDF scanning require the native build. Import CSV or paste a row here.');
  const { words, pages } = await reader.read(uri, page);
  return { words, pages };
}
