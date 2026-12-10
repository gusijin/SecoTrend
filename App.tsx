import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { C } from './src/theme';
import { StockDetailScreen } from './src/screens/StockDetailScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        <StockDetailScreen />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
