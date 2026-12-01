import {Image} from 'react-native';
import Text from './CampaignText';
import StoryDialogueText from './StoryDialogueText';
import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';
export default function HelpText({text,style}:{text:string;style?:any}){useLanguage();return <Text translate={false} style={style}>{t(text).split(/(\[cash\]|\[people\])/g).map((part,i)=>part==='[cash]'||part==='[people]'?<Text translate={false} key={i}>[<Image accessibilityLabel={t(part==='[cash]'?'Cash':'Crew')} source={part==='[cash]'?require('../assets/vice/icons/cash.webp'):require('../assets/vice/icons/people.webp')} style={{width:20,height:20}}/>]</Text>:<StoryDialogueText key={i} text={part}/>)}</Text>;}
