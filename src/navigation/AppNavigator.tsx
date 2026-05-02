import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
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
import MiniPlayer from '../components/MiniPlayer';

import {
  MusicNoteIcon, SearchIcon, RadioIcon, DJIcon,
} from '../components/icons/Icons';
import { colors } from '../theme/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function TabBarWithPlayer({ state, navigation }: any) {
  const insets = useSafeAreaInsets();

  const tabs = [
    { name: 'Library', Icon: MusicNoteIcon },
    { name: 'Search',  Icon: SearchIcon },
    { name: 'Radio',   Icon: RadioIcon },
    { name: 'DJ',      Icon: DJIcon },
  ];

  return (
    <View style={styles.tabBarWrapper}>
      <MiniPlayer />
      <View style={[styles.tabBarContainer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType="dark"
          blurAmount={40}
          reducedTransparencyFallbackColor={colors.bg2}
        />
        <View style={styles.tabBarBorder} />
        <View style={styles.tabBarItems}>
          {state.routes.map((route: any, index: number) => {
            const focused = state.index === index;
            const { Icon } = tabs[index] ?? { Icon: MusicNoteIcon };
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
                android_ripple={{ color: colors.accentSoft, radius: 28, borderless: true }}
              >
                <Icon size={25} color={focused ? colors.accent : colors.textTertiary} strokeWidth={focused ? 2.2 : 1.7} />
                {focused && <View style={[styles.tabDot, { backgroundColor: colors.accent }]} />}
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
    <Tab.Navigator tabBar={(props) => <TabBarWithPlayer {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Search"  component={SearchScreen} />
      <Tab.Screen name="Radio"   component={RadioScreen} />
      <Tab.Screen name="DJ"      component={DJModeScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: colors.accent,
          background: colors.bg0,
          card: colors.bg2,
          text: colors.text,
          border: colors.border,
          notification: colors.accent,
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: colors.bg0 },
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
              opacity: current.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
            },
          }),
          transitionSpec: {
            open:  { animation: 'spring', config: { damping: 22, stiffness: 200, mass: 0.8 } },
            close: { animation: 'spring', config: { damping: 22, stiffness: 200, mass: 0.8 } },
          },
        }}
      >
        <Stack.Screen name="Main"         component={MainTabs} />
        <Stack.Screen name="NowPlaying"   component={NowPlayingScreen}    options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="Queue"        component={QueueScreen}         options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="OnlineSearch" component={OnlineSearchScreen}  options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
        <Stack.Screen name="Settings"     component={SettingsScreen}      options={{ gestureEnabled: true, gestureDirection: 'vertical' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBarWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  tabBarContainer: { position: 'relative', overflow: 'hidden' },
  tabBarBorder: { position: 'absolute', top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  tabBarItems: { flexDirection: 'row', height: 54 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, gap: 4 },
  tabDot: { width: 4, height: 4, borderRadius: 2 },
});
