import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { useFonts, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Baloo2_700Bold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { PomodoroProvider } from '../components/PomodoroManager';
import { ProgressionProvider } from '../components/ProgressionManager';
import { View, StyleSheet } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    'Nunito-Regular': Nunito_400Regular,
    'Nunito-SemiBold': Nunito_600SemiBold,
    'Nunito-Bold': Nunito_700Bold,
    'Nunito-ExtraBold': Nunito_800ExtraBold,
    'Baloo2-Bold': Baloo2_700Bold,
    'Baloo2-ExtraBold': Baloo2_800ExtraBold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <ProgressionProvider>
      <PomodoroProvider>
        <View style={styles.container}>
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </PomodoroProvider>
    </ProgressionProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
