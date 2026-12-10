import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import type { Quote } from '../types';

export function Header({ quote }: { quote: Quote }) {
  return (
    <View style={styles.root}>
      <Text style={styles.back}>‹</Text>

      <View style={styles.titleWrap}>
        <View style={styles.titleRow}>
          <Text style={styles.arrow}>◀</Text>
          <Text style={styles.title} numberOfLines={1}>
            {quote.name}
          </Text>
          <Text style={styles.arrow}>▶</Text>
        </View>
        <Text style={styles.sub} numberOfLines={1}>
          {quote.code} {quote.statusText} {quote.timeText}
        </Text>
      </View>

      <Text style={styles.more}>···</Text>
      <View style={styles.search}>
        <View style={styles.lens} />
        <View style={styles.handle} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: C.bg,
  },
  back: { fontSize: 30, lineHeight: 32, color: C.text, width: 28 },
  titleWrap: { flex: 1, alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 18, fontWeight: '500', color: C.text },
  arrow: { fontSize: 11, color: C.text },
  sub: { marginTop: 2, fontSize: 11, color: C.textSub },
  more: { fontSize: 18, color: C.text, marginRight: 14 },
  search: { width: 22, height: 22, justifyContent: 'center', alignItems: 'center' },
  lens: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.text,
  },
  handle: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 7,
    height: 2,
    borderRadius: 1,
    backgroundColor: C.text,
    transform: [{ rotate: '45deg' }],
  },
});
