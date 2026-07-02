import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, BadgeId } from '../domain/badges';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';

const BADGE_EMOJI: Record<BadgeId, string> = {
  explorer: '🧭',
  regular: '🪑',
  pizzaLover: '🍕',
  critic: '⭐',
  globetrotter: '🌍',
  gourmet: '🍽️',
};

export function BadgesRow({ badges }: { badges: Badge[] }) {
  const { palette } = useTheme();
  const { t } = useI18n();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.row}>
        {badges.map((b) => (
          <View
            key={b.id}
            style={[
              styles.badge,
              {
                backgroundColor: b.earned ? palette.primary : palette.surfaceAlt,
                borderColor: b.earned ? palette.primary : palette.border,
                opacity: b.earned ? 1 : 0.75,
              },
            ]}
          >
            <Text style={styles.emoji}>{BADGE_EMOJI[b.id]}</Text>
            <Text
              style={[
                styles.name,
                { color: b.earned ? palette.primaryText : palette.text },
              ]}
              numberOfLines={1}
            >
              {t(`badge_${b.id}`)}
            </Text>
            <Text
              style={[
                styles.desc,
                { color: b.earned ? palette.primaryText : palette.textMuted },
              ]}
              numberOfLines={2}
            >
              {t(`badgeDesc_${b.id}`)}
            </Text>
            <Text
              style={[
                styles.progress,
                { color: b.earned ? palette.primaryText : palette.textMuted },
              ]}
            >
              {b.earned ? '🏅' : `${Math.min(b.count, b.target)}/${b.target}`}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  badge: {
    width: 128,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
  },
  emoji: { fontSize: 28 },
  name: { fontSize: 13, fontWeight: '800', marginTop: 6 },
  desc: { fontSize: 10, fontWeight: '600', marginTop: 3, textAlign: 'center' },
  progress: { fontSize: 12, fontWeight: '800', marginTop: 6 },
});
