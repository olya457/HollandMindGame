import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

import LoaderScreen from '../screens/LoaderScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import MenuScreen from '../screens/MenuScreen';

import SinglePlayerScreen from '../screens/SinglePlayerScreen';
import SinglePlayerIntroScreen from '../screens/singlePlayer/SinglePlayerIntroScreen';
import SinglePlayerSessionScreen from '../screens/singlePlayer/SinglePlayerSessionScreen';

import PlayWithFriendsScreen from '../screens/PlayWithFriendsScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import TicketsExchangeScreen from '../screens/TicketsExchangeScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Loader"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Loader" component={LoaderScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Menu" component={MenuScreen} />
        <Stack.Screen name="SinglePlayer" component={SinglePlayerScreen} />
        <Stack.Screen name="SinglePlayerIntro" component={SinglePlayerIntroScreen} />
        <Stack.Screen name="SinglePlayerSession" component={SinglePlayerSessionScreen} />

        <Stack.Screen name="PlayWithFriends" component={PlayWithFriendsScreen} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Stack.Screen name="TicketsExchange" component={TicketsExchangeScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
