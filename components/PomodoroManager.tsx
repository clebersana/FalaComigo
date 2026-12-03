import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Modal, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, RADIUS, SHADOWS } from '../theme/theme';

type PomodoroState = 'BOOTING' | 'SETUP' | 'PLAYING' | 'WAITING' | 'LOCKED';

interface PomodoroContextData {
  appState: PomodoroState;
  reportLevelCompleted: () => void;
}

const PomodoroContext = createContext<PomodoroContextData>({
  appState: 'BOOTING',
  reportLevelCompleted: () => {},
});

export const usePomodoro = () => useContext(PomodoroContext);

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const PomodoroProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();

  // === STATES ===
  const [appState, setAppState] = useState<PomodoroState>('BOOTING');
  const [playTimeMinutes, setPlayTimeMinutes] = useState(15);
  const [timeRemainingSec, setTimeRemainingSec] = useState(0);
  const [lockTimeRemainingSec, setLockTimeRemainingSec] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // === ANIMATIONS ===
  const progressAnim = useRef(new Animated.Value(0)).current; 
  const lockAnim = useRef(new Animated.Value(0)).current; 
  const mouseBiteAnim = useRef(new Animated.Value(0)).current; 
  const biteLoop = useRef<Animated.CompositeAnimation | null>(null);

  const ALLOWED_TIMES = [1, 2, 3, 4, 5, 10, 15, 20];

  useEffect(() => {
    // Tenta autoiniciar lendo o AsyncStorage
    const loadSavedTime = async () => {
      try {
        const val = await AsyncStorage.getItem('@fala_comigo_pomodoro_time');
        if (val) {
          const parsed = parseInt(val, 10);
          setPlayTimeMinutes(parsed);
          triggerStartPlaying(parsed);
        } else {
          setAppState('SETUP');
        }
      } catch (e) {
        setAppState('SETUP');
      }
    };
    loadSavedTime();
  }, []);

  // Monitora se a criança chegou no MAPA com o tempo estourado (para travar o App preventivamente)
  useEffect(() => {
    if (appState === 'WAITING') {
       if (pathname === '/trilha' || pathname === '/jogos-livres' || pathname === '/') {
          reportLevelCompleted();
       }
    }
  }, [pathname, appState]);

  // === TIMERS LOGIC ===
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (appState === 'PLAYING') {
      interval = setInterval(() => {
        setTimeRemainingSec(prev => {
          if (prev <= 1) {
            setAppState('WAITING');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (appState === 'LOCKED') {
      interval = setInterval(() => {
        setLockTimeRemainingSec(prev => {
          if (prev <= 1) {
            setAppState('SETUP');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [appState]);

  // === HANDLERS ===
  const handleUserSetupConfirm = async () => {
    await AsyncStorage.setItem('@fala_comigo_pomodoro_time', playTimeMinutes.toString());
    triggerStartPlaying(playTimeMinutes);
  };

  const triggerStartPlaying = (minutes: number) => {
    setAppState('PLAYING');
    setTimeRemainingSec(minutes * 60);

    // Bitting animation
    biteLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(mouseBiteAnim, { toValue: 1, duration: 150, easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(mouseBiteAnim, { toValue: 0, duration: 150, easing: Easing.linear, useNativeDriver: false })
      ])
    );
    biteLoop.current.start();

    // Cheese bar shrinking
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: minutes * 60 * 1000,
      easing: Easing.linear,
      useNativeDriver: false
    }).start();
  };

  const reportLevelCompleted = () => {
    if (appState === 'WAITING') {
      setAppState('LOCKED');
      const lockMinutes = playTimeMinutes * 5;
      setLockTimeRemainingSec(lockMinutes * 60);

      // Lock pie chart animation
      lockAnim.setValue(0);
      Animated.timing(lockAnim, {
         toValue: 1, 
         duration: lockMinutes * 60 * 1000, 
         easing: Easing.linear,
         useNativeDriver: false 
      }).start();
      
      if (biteLoop.current) biteLoop.current.stop();
    }
  };

  // Setup input logic
  const timeIndex = ALLOWED_TIMES.indexOf(playTimeMinutes) !== -1 ? ALLOWED_TIMES.indexOf(playTimeMinutes) : 4;
  const handleMinus = () => setPlayTimeMinutes(ALLOWED_TIMES[Math.max(0, timeIndex - 1)]);
  const handlePlus = () => setPlayTimeMinutes(ALLOWED_TIMES[Math.min(ALLOWED_TIMES.length - 1, timeIndex + 1)]);

  // Animation readers
  const getWidthLeft = () => progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const getWidthRight = () => progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['100%', '0%'] });
  const getMouseShake = () => mouseBiteAnim.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '12deg'] });
  const getMouseScale = () => mouseBiteAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });

  // === UI RENDERERS ===
  const renderSetup = () => (
    <View style={styles.fullScreenBg}>
      <View style={styles.card}>
        <Text style={styles.title}>Definir Novo Jogo</Text>
        <Text style={styles.subtitle}>Quanto tempo a criança vai brincar agora?</Text>
        
        <View style={styles.row}>
          <TouchableOpacity style={styles.minBtn} onPress={handleMinus}>
             <Text style={styles.minBtnText}>-</Text>
          </TouchableOpacity>
          <View style={styles.displayTime}>
             <Text style={styles.displayNumber}>{playTimeMinutes}</Text>
             <Text style={styles.displayLabel}>Minutos</Text>
          </View>
          <TouchableOpacity style={styles.minBtn} onPress={handlePlus}>
             <Text style={styles.minBtnText}>+</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={handleUserSetupConfirm}>
          <Text style={styles.primaryBtnText}>🐭 Salvar e Brincar!</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderHUD = () => {
    const mins = Math.max(0, Math.ceil(timeRemainingSec / 60));
    return (
      <View style={styles.hudOverlay} pointerEvents="box-none">
        
        {/* Toggle Mode Navigation Global (Menu Expansível) */}
        <View style={styles.globalNavToggle} pointerEvents="box-none">
           {!isMenuOpen ? (
             <TouchableOpacity 
                style={styles.navMenuBtn}
                onPress={() => setIsMenuOpen(true)}
             >
                <Text style={styles.navBtnTextActive}>☰ Menu</Text>
             </TouchableOpacity>
           ) : (
             <View style={styles.expandedMenuContainer} pointerEvents="auto">
                <TouchableOpacity style={styles.menuItem} onPress={() => { setIsMenuOpen(false); router.replace('/trilha'); }}>
                  <Text style={styles.menuItemText}>🗺️ Trilha Inicial</Text>
                </TouchableOpacity>
                <View style={styles.menuLine} />
                <TouchableOpacity style={styles.menuItem} onPress={() => { setIsMenuOpen(false); router.replace('/jogos-livres'); }}>
                  <Text style={styles.menuItemText}>🎮 Jogos Livres</Text>
                </TouchableOpacity>
                <View style={styles.menuLine} />
                <TouchableOpacity style={styles.menuItem} onPress={() => { setIsMenuOpen(false); setAppState('SETUP'); }}>
                  <Text style={styles.menuItemText}>⏱️ Ajustar Pomodoro</Text>
                </TouchableOpacity>
                <View style={styles.menuLine} />
                <TouchableOpacity style={[styles.menuItem, { backgroundColor: '#F3F4F6' }]} onPress={() => setIsMenuOpen(false)}>
                  <Text style={[styles.menuItemText, { color: COLORS.inkSoft, textAlign: 'center' }]}>Fechar</Text>
                </TouchableOpacity>
             </View>
           )}
        </View>

        {appState === 'PLAYING' && (
          <View style={[styles.card, styles.hudCard]}>
            <View style={styles.cheeseTrack}>
              <Animated.View style={[styles.cheeseRemaining, { left: getWidthLeft(), width: getWidthRight() }]} />
              <Animated.View style={[
                 styles.mouseIcon, 
                 { left: getWidthLeft(), transform: [{ rotate: getMouseShake() }, { scale: getMouseScale() }] }
              ]}>
                <Text style={{ fontSize: 44 }}>🐭</Text>
              </Animated.View>
            </View>
            <Text style={styles.statusText}>
              O ratinho está caminhando... falta pouco!
            </Text>
          </View>
        )}
        
        {appState === 'WAITING' && (
          <View style={[styles.card, styles.warningBanner]}>
             <Text style={{ fontSize: 32 }}>⏰</Text>
             <Text style={styles.warningText}>O Queijo acabou! Conclua o jogo para o ratinho dormir.</Text>
          </View>
        )}
      </View>
    );
  };

  const renderLockScreen = () => {
     const lockMins = Math.floor(lockTimeRemainingSec / 60);
     const lockSecs = lockTimeRemainingSec % 60;
     const formattedTime = `${lockMins}:${lockSecs.toString().padStart(2, '0')}`;

     const radius = 90;
     const circumference = 2 * Math.PI * radius;
     const strokeDashoffset = lockAnim.interpolate({
       inputRange: [0, 1],
       outputRange: [0, circumference]
     });

     return (
        <View style={styles.fullScreenBg}>
          <View style={[styles.card, { backgroundColor: '#F0F9FF', borderColor: '#C8E6FB' }]}>
            <Text style={{ fontSize: 60, textAlign: 'center', marginBottom: 15 }}>🐭💤</Text>
            <Text style={[styles.title, { color: COLORS.skyDeep }]}>O Ratinho Foi Dormir!</Text>
            <Text style={styles.subtitle}>
               A barriga dele está cheia de queijo. Agora ele precisa descansar bastante para voltar a brincar depois!
            </Text>

            <View style={styles.lockTimerRing}>
               <Svg width="200" height="200" style={styles.svgOverlay} viewBox="0 0 200 200">
                 <Circle cx="100" cy="100" r={radius} stroke="#E2F2FE" strokeWidth="15" fill="none" />
                 <AnimatedCircle 
                    cx="100" cy="100" r={radius} 
                    stroke={COLORS.skyDeep} 
                    strokeWidth="15" 
                    strokeLinecap="round"
                    fill="none" 
                    strokeDasharray={circumference} 
                    strokeDashoffset={strokeDashoffset}
                    rotation="-90" 
                    originX="100"
                    originY="100"
                 />
               </Svg>
               <View style={styles.lockTimerCenter}>
                  <Text style={styles.lockTimerBig}>{formattedTime}</Text>
               </View>
            </View>

            <Text style={[styles.subtitle, { marginTop: 15, fontWeight: 'bold' }]}>
               Que tal você também ir brincar com seus brinquedos de verdade fora da telinha?
            </Text>
          </View>
        </View>
     );
  }

  return (
    <PomodoroContext.Provider value={{ appState, reportLevelCompleted }}>
      <View style={styles.wrapper}>
        {children}
        
        {/* Renderização Condicional Limpa por Z-Index Absoluto */}
        {appState === 'BOOTING' && <View style={styles.fullScreenBg} />}
        {appState === 'SETUP' && renderSetup()}
        {(appState === 'PLAYING' || appState === 'WAITING') && renderHUD()}
        {appState === 'LOCKED' && renderLockScreen()}
      </View>
    </PomodoroContext.Provider>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  fullScreenBg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    padding: 20,
  },
  hudOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-start',
    alignItems: 'center',
    zIndex: 9998,
    paddingTop: 50,
    paddingHorizontal: 20
  },
  card: {
    backgroundColor: '#FFF',
    width: '100%',
    maxWidth: 450,
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.line,
    ...SHADOWS.card,
    alignItems: 'center',
  },
  hudCard: {
    padding: 16,
    paddingBottom: 0,
    maxWidth: 500,
  },
  title: {
    fontFamily: 'Baloo2-ExtraBold',
    fontSize: 24,
    color: COLORS.ink,
    textAlign: 'center',
    marginBottom: 8
  },
  subtitle: {
    fontFamily: 'Nunito-SemiBold',
    fontSize: 16,
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginBottom: 24
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 30
  },
  displayTime: { alignItems: 'center', minWidth: 100 },
  displayNumber: { fontFamily: 'Baloo2-ExtraBold', fontSize: 48, color: COLORS.ink, lineHeight: 60 },
  displayLabel: { fontFamily: 'Baloo2-Bold', fontSize: 18, color: COLORS.inkSoft },
  minBtn: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF', borderWidth: 3,
    borderColor: '#EFEFEF', justifyContent: 'center', alignItems: 'center', ...SHADOWS.card
  },
  minBtnText: { fontFamily: 'Baloo2-ExtraBold', fontSize: 22, color: COLORS.skyDeep },
  primaryBtn: {
    backgroundColor: '#4A7332', paddingVertical: 14, paddingHorizontal: 24,
    borderRadius: RADIUS.lg, width: '100%', alignItems: 'center', ...SHADOWS.card
  },
  primaryBtnText: { fontFamily: 'Baloo2-ExtraBold', fontSize: 20, color: '#FFF' },
  
  // HUD Queijo
  cheeseTrack: {
    width: '100%', height: 24, backgroundColor: '#F3F4F6', borderRadius: 12,
    position: 'relative', marginBottom: 26, marginTop: 10
  },
  cheeseRemaining: {
    position: 'absolute', height: '100%', backgroundColor: '#FFDF40',
    borderTopRightRadius: 12, borderBottomRightRadius: 12, borderWidth: 2, borderColor: '#E5C052', borderLeftWidth: 0,
  },
  mouseIcon: { position: 'absolute', top: -24, marginLeft: -25 },
  statusText: { fontFamily: 'Baloo2-Bold', fontSize: 14, color: COLORS.inkSoft, marginBottom: 10, textAlign: 'center' },
  
  // Warning
  warningBanner: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF9E6', borderWidth: 2, borderColor: '#FBDA61', padding: 16, gap: 12
  },
  warningText: { flex: 1, fontFamily: 'Baloo2-Bold', fontSize: 18, color: '#8B6B15' },

  // Lock Screen
  lockTimerRing: { width: 200, height: 200, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  svgOverlay: { position: 'absolute', top: 0, left: 0 },
  lockTimerCenter: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF', width: 140, height: 140, borderRadius: 70, ...SHADOWS.card
  },
  lockTimerBig: { fontFamily: 'Baloo2-ExtraBold', fontSize: 36, color: COLORS.skyDeep },
  
  // Navigation Toggle
  globalNavToggle: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 50,
    right: 20,
    alignItems: 'flex-end',
    zIndex: 9999,
  },
  navMenuBtn: {
    backgroundColor: '#3A3542',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#26222D',
    ...SHADOWS.card,
  },
  navBtnTextActive: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 16,
    color: '#FFF',
  },
  expandedMenuContainer: {
    backgroundColor: '#FFF',
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.line,
    width: 220,
    ...SHADOWS.phone,
    overflow: 'hidden',
  },
  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuItemText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 16,
    color: COLORS.ink,
  },
  menuLine: {
    height: 1,
    backgroundColor: COLORS.line,
    width: '100%'
  }
});
