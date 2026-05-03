import React from 'react';
import { View, Text, StyleSheet, Pressable, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { BlurView } from '@react-native-community/blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LibraryScreen from '../screens/LibraryScreen';
import NowPlayingScreen from '../screens/NowPlayingScreen';
import QueueScreen from '../screens/QueueScreen';
import DJModeScreen from '../screens/DJModeScreen';
import { SearchScreen, RadioScreen } from '../screens/OtherScreens';
import OnlineSearchScreen from '../screens/OnlineSearchScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PlaylistDetailScreen from '../screens/PlaylistDetailScreen';
import MiniPlayer from '../components/MiniPlayer';

import {
  MusicNoteIcon, SearchIcon, RadioIcon, DJIcon,
} from '../components/icons/Icons';
import { lightColors, darkColors } from '../theme/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const TABS = [
  { name: 'Library', label: 'Library', Icon: MusicNoteIcon },
  { name: 'Search',  label: 'Search',  Icon: SearchIcon },
  { name: 'Radio',   label: 'Radio',   Icon: RadioIcon },
  { name: 'DJ',      label: 'DJ Mode', Icon: DJIcon },
];

function TabBarWithPlayer({ state, navigation }: any) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const C = scheme === 'light' ? lightColors : darkColors;

  return (
    <View style={styles.tabBarWrapper}>
      <MiniPlayer />
      <View
        style={[
          styles.tabBarContainer,
          { paddingBottom: Math.max(insets.bottom, 10), backgroundColor: C.isDark ? 'transparent' : 'rgba(255,255,255,0.92)' },
        ]}
      >
        {/* Blur background */}
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType={C.isDark ? 'dark' : 'light'}
          blurAmount={50}
          reducedTransparencyFallbackColor={C.bg1}
        />

        {/* Top separator */}
        <View style={[styles.topBorder, { backgroundColor: C.border }]} />

        {/* Tab items */}
        <View style={styles.tabBarItems}>
          {state.routes.map((route: any, index: number) => {
            const focused = state.index === index;
            const { Icon, label } = TABS[index] ?? TABS[0];
            const iconColor = focused ? C.accent : C.textSecondary;

            return (
              <Pressable
                key={route.key}
                style={styles.tabItem}
                onPress={() => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigation.navigate(route.name);
                  }
                }}
                android_ripple={{ color: C.accentSoft, radius: 32, borderless: true }}
              >
                {/* Active pill highlight */}
                {focused && (
                  <View style={[styles.activePill, { backgroundColor: C.accentSoft }]} />
                )}
                <Icon size={24} color={iconColor} strokeWidth={focused ? 2.2 : 1.8} />
                <Text style={[
                  styles.tabLabel,
                  { color: focused ? C.accent : C.textSecondary },
                  focused && styles.tabLabelActive,
                ]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBarWithPlayer {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Search"  component={SearchScreen} />
      <Tab.Screen name="Radio"   component={RadioScreen} />
      <Tab.Screen name="DJ"      component={DJModeScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const scheme = useColorScheme();
  const C = scheme === 'light' ? lightColors : darkColors;

  return (
    <NavigationContainer
      theme={{
        dark: C.isDark,
        colors: {
          primary:      C.accent,
          background:   C.bg0,
          card:         C.bg1,
          text:         C.text,
          border:       C.border,
          notification: C.accent,
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: C.bg0 },
          gestureEnabled: true,
          gestureDirection: 'vertical',
          cardStyleInterpolator: ({ current, layouts }) => ({
            cardStyle: {
              transform: [{
                translateY: current.progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [layouts.screen.height, 0],
                }),
              }],
            },
            overlayStyle: {
              opacity: current.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }),
            },
          }),
          transitionSpec: {
            open:  { animation: 'spring', config: { damping: 22, stiffness: 200, mass: 0.8 } },
            close: { animation: 'spring', config: { damping: 22, stiffness: 200, mass: 0.8 } },
          },
        }}
      >
        <Stack.Screen name="Main"         component={MainTabs} />
        <Stack.Screen name="NowPlaying"   component={NowPlayingScreen}   options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="Queue"        component={QueueScreen}        options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="OnlineSearch" component={OnlineSearchScreen} options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="Settings"        component={SettingsScreen}        options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="PlaylistDetail"  component={PlaylistDetailScreen}  options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
  },
  tabBarContainer: {
    position: 'relative', overflow: 'hidden',
  },
  topBorder: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: StyleSheet.hairlineWidth,
  },
  tabBarItems: {
    flexDirection: 'row',
    height: 56,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 3,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 4, left: 6, right: 6, bottom: 4,
    borderRadius: 14,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
});

