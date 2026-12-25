import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { C } from './src/theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <View style={styles.shell}>
        <SafeAreaView style={styles.frame} edges={['top', 'bottom']}>
          <WithSkiaWeb
            opts={{ locateFile: (file) => `/${file}` }}
            getComponent={async () => {
              const mod = await import('./src/screens/StockDetailScreen');
              return { default: mod.StockDetailScreen };
            }}
            fallback={
              <View style={styles.loading}>
                <Text style={styles.loadingText}>正在加载行情画布…</Text>
              </View>
            }
          />
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#EEF1F5',
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    backgroundColor: C.bg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg,
  },
  loadingText: {
    fontSize: 14,
    color: C.textSub,
  },
});
