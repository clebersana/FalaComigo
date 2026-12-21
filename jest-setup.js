// @testing-library/react-native v12+ inclui matchers automaticamente

// AsyncStorage Mock
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Expo Router Mock
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => '/',
  useLocalSearchParams: () => ({}),
}));

// Expo Speech Mock
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

// Expo Audio Mock
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({
    play: jest.fn(),
    remove: jest.fn(),
    pause: jest.fn(),
  })),
}));

// Expo Camera Mock
jest.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: () => [
    { granted: true, canAskAgain: false },
    jest.fn(),
  ],
}));

// Mock Animatable (Animated from react-native is mostly handled by jest-expo, but let's be safe for loop timers)
jest.useFakeTimers();
