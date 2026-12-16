import {ScrollView,StyleSheet} from 'react-native';
import Text from '../../CampaignText';
import type {P} from '../ui';
import {F,V} from './theme';

// The Deeds tab: empty for now, just its title (Fortune, December 2026). The Great Quest, the rival card, the bannermen
// bar and the realms' Hall of Heroes were removed with the bannermen mechanic (strategy/classic-stream.js BANNERMEN);
// Fortune will spec what goes here and where.
export function StreamHub(_props:Partial<P>){
 return <ScrollView contentContainerStyle={st.page} showsVerticalScrollIndicator={false}>
  <Text accessibilityRole="header" style={st.title}>Deeds</Text>
 </ScrollView>;
}

const st=StyleSheet.create({
 page:{paddingHorizontal:6,paddingTop:12,paddingBottom:52},
 title:{fontFamily:F.display,fontSize:32,lineHeight:40,color:V.moon},
});
