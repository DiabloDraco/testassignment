import type { AttachmentGroup } from '@chat/shared';
import type { ReactElement } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedAttachments } from '@/hooks/use-shared-attachments';
import { useT } from '@/stores/settings-store';
import { useColors } from '@/theme/use-theme';
import { MediaAttachment } from '../attachments/MediaAttachment';
import { Button } from '../ui/Button';
import { Label } from '../ui/Label';
import { SharedRow } from './SharedRow';

const COLUMNS = 3;
const GAP = 2;

interface Props {
  conversationId: string;
  group: AttachmentGroup;
  peerName: string;
  /** Карточка собеседника: прокручивается вместе со списком */
  header: ReactElement;
}

/** Одна вкладка профиля: плитка с фото и видео или список остального. */
export function SharedAttachments({
  conversationId,
  group,
  peerName,
  header,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const shared = useSharedAttachments(conversationId, group);
  const { items, hasMore, loading, error, loadMore } = shared;
  const media = group === 'media';
  const tile = (width - GAP * (COLUMNS - 1)) / COLUMNS;

  return (
    <FlatList
      data={items}
      keyExtractor={({ id }) => String(id)}
      numColumns={media ? COLUMNS : 1}
      columnWrapperStyle={media ? styles.tiles : undefined}
      ListHeaderComponent={header}
      ListFooterComponent={<Footer group={group} shared={shared} />}
      contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !loading && !error) loadMore();
      }}
      renderItem={({ item }) =>
        media ? (
          <MediaAttachment
            attachment={item.attachment}
            upload={null}
            tile={tile}
          />
        ) : (
          <SharedRow message={item} peerName={peerName} />
        )
      }
    />
  );
}

interface FooterProps {
  group: AttachmentGroup;
  shared: ReturnType<typeof useSharedAttachments>;
}

function Footer({
  group,
  shared: { items, hasMore, loading, error, loadMore },
}: FooterProps) {
  const t = useT();
  const colors = useColors();
  const empty = {
    media: t('Фото и видео пока нет'),
    files: t('Файлов пока нет'),
    voice: t('Голосовых и кружков пока нет'),
  }[group];
  const text =
    error ??
    (loading ? t('Загружаем…') : !hasMore && !items.length ? empty : null);
  const button = error
    ? t('Повторить')
    : hasMore && !loading
      ? t('Показать ещё')
      : null;
  return (
    <View style={styles.footer}>
      {text && (
        <Label center color={colors.hint}>
          {text}
        </Label>
      )}
      {button && <Button title={button} onPress={loadMore} />}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { gap: GAP, marginTop: GAP },
  footer: { alignItems: 'center', gap: 4, padding: 20 },
});
