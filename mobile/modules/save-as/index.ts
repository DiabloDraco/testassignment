import { requireOptionalNativeModule } from 'expo';

interface SaveAsModule {
  /** Адрес нового пустого файла или null, если человек передумал */
  pickAsync(name: string, type: string): Promise<string | null>;
}

// Модуль есть только в сборке под Android. В Expo Go и на iOS здесь null.
// expo-intent-launcher для этого не подходит: вместо адреса он отдаёт описание Intent
export default requireOptionalNativeModule<SaveAsModule>('SaveAs');
