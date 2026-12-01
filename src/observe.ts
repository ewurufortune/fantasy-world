import type {ComponentType} from 'react';
import {requireOptionalNativeModule} from 'expo';
import {Platform} from 'react-native';

// EAS Observe needs its native modules, which Expo Go and web don't have.
// Load it only in development and production builds so Expo Go keeps working.
const available=Platform.OS!=='web'&&!!requireOptionalNativeModule('ExpoObserve')&&!!requireOptionalNativeModule('ExpoAppMetrics');
const observe:typeof import('expo-observe')|null=available?require('expo-observe'):null;

export function wrapObserveRoot<P extends Record<string,unknown>>(Component:ComponentType<P>):ComponentType<P>{
 return observe?observe.ObserveRoot.wrap(Component):Component;
}

let interactiveMarked=false;
export function markInteractive(){
 if(!observe||interactiveMarked)return;
 interactiveMarked=true;
 observe.Observe.markInteractive();
}
