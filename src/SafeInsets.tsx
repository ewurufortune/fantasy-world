import {StyleSheet,View,type ViewProps} from 'react-native';
import {useSafeAreaInsets,type Edge} from 'react-native-safe-area-context';

// Pads content away from the status bar, notch and home indicator using the app's measured insets.
// Use inside a Modal, where the native SafeAreaView cannot be relied on to receive insets.
export function InsetView({edges=['top','bottom','left','right'],style,...props}:ViewProps&{edges?:readonly Edge[]}){
 const insets=useSafeAreaInsets(),flat=StyleSheet.flatten(style)||{};
 const base=(edge:'Top'|'Bottom'|'Left'|'Right',axis:'paddingVertical'|'paddingHorizontal')=>Number(flat[`padding${edge}`]??flat[axis]??flat.padding??0);
 return <View {...props} style={[style,{
  paddingTop:base('Top','paddingVertical')+(edges.includes('top')?insets.top:0),
  paddingBottom:base('Bottom','paddingVertical')+(edges.includes('bottom')?insets.bottom:0),
  paddingLeft:base('Left','paddingHorizontal')+(edges.includes('left')?insets.left:0),
  paddingRight:base('Right','paddingHorizontal')+(edges.includes('right')?insets.right:0),
 }]}/>;
}
