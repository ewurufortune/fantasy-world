import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';
import Text from './CampaignText';
import {dialogueEmphasis} from './dialogue-emphasis.mjs';
import {fundsText} from './strategy/currency.mjs';
import {factionText} from './strategy/terminology.mjs';
export default function StoryDialogueText({text}:{text:string}){
 useLanguage();const translated=t(fundsText(factionText(t(text))));
 return <>{dialogueEmphasis(translated).map((part:{text:string;bold:boolean},index:number)=><Text translate={false} key={index} style={part.bold?{fontWeight:'700'}:undefined}>{part.text}</Text>)}</>;
}
