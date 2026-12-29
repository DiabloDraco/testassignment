import { requireNativeModule } from 'expo';

interface SaveAsModule {
  /** Адрес нового пустого файла или null, если человек передумал */
  pickAsync(name: string, type: string): Promise<string | null>;
}

// expo-intent-launcher для этого не подходит: вместо адреса он отдаёт описание Intent
export default requireNativeModule<SaveAsModule>('SaveAs');
