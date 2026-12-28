import { useState } from 'react';
import { useT } from '../../stores/settings-store';
import { FolderList } from '../folders/FolderList';
import { CloseIcon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { AppearancePanel } from './AppearancePanel';
import { LanguagePanel } from './LanguagePanel';
import { ProfilePanel } from './ProfilePanel';
import { SettingsMenu } from './SettingsMenu';

export type SettingsSection =
  'menu' | 'profile' | 'appearance' | 'folders' | 'language';

interface Props {
  /** С какого экрана открыть. На нём нет кнопки «назад» */
  initial: SettingsSection;
  onClose: () => void;
}

export function Settings({ initial, onClose }: Props) {
  const t = useT();
  const [section, setSection] = useState(initial);
  const back = section === initial ? undefined : () => setSection(initial);

  return (
    <Modal className="settings" label={t('Настройки')} onClose={onClose}>
      {section === 'menu' && <SettingsMenu onOpen={setSection} />}
      {section === 'profile' && (
        <ProfilePanel onBack={back} onSaved={back ?? onClose} />
      )}
      {section === 'appearance' && <AppearancePanel onBack={back} />}
      {section === 'language' && <LanguagePanel onBack={back} />}
      {section === 'folders' && <FolderList onBack={back} />}
      <button
        type="button"
        className="icon-button settings-close"
        aria-label={t('Закрыть')}
        onClick={onClose}
      >
        <CloseIcon />
      </button>
    </Modal>
  );
}
