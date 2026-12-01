import Text from './src/CampaignText';
import TextInput from './src/LocalizedTextInput';
import type { ScrollViewInstance } from 'react-native';
import {storyAppearance,storyOptionAllowed} from './src/story-appearance.mjs';
import { useEffect, useRef, useState } from 'react';
import { Clipboard, Platform, ImageBackground, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from './src/RoundedLinearGradient';
import { StatusBar } from 'expo-status-bar';
import Character from './src/Character';
import BodyPartPicker, { type BodyPart } from './src/BodyPartPicker';
import { editorControls, changeAppearance, copyLimbToOther } from './src/editor-controls.mjs';
import { actions, controlGroups, defaultAppearance, stationaryPerformance, canPlayAction } from './src/character.mjs';
import { generateRandomCharacter } from './src/random-character.mjs';
import { chapterOneLines } from './src/story';
import { generateStoryCast } from './src/story-cast.mjs';
import type { ActionRequest, Appearance } from './src/character-types';

const idle: ActionRequest = { id: 1, sequence: 0 };
export function Editor({ appearance, setAppearance, onBack, storyMode=false }: {
  storyMode?:boolean; appearance: Appearance; setAppearance: (value: Appearance) => void; onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const [copyMessage,setCopyMessage]=useState('');
  const [copyFallback,setCopyFallback]=useState('');
  async function copyProps(){
    const value=JSON.stringify({appearance},null,2);
    try {
      if(Platform.OS==='web')await navigator.clipboard.writeText(value);
      else Clipboard.setString(value);
      setCopyMessage('Copied');setCopyFallback('');
    }catch{setCopyMessage('Select and copy below');setCopyFallback(value);}
  }
  useEffect(()=>{setCopyMessage('');setCopyFallback('');},[appearance]);
  const [side, setSide] = useState('front');
  const [tab, setTab] = useState(controlGroups[0]);
  const [action, setAction] = useState(idle);
  const [location, setLocation] = useState(0);
  const [face, setFace] = useState(false);
  const [facing, setFacing] = useState(1);
  const optionsScroll = useRef<ScrollViewInstance>(null);
  const tabsScroll = useRef<ScrollViewInstance>(null);
  const optionPositions = useRef<Record<string,number>>({});
  const tabPositions = useRef<Record<string,number>>({});
  const [selection,setSelection] = useState<BodyPart | null>(null);
  const selectedControl = selection?.id === 'torso' && appearance.bodyType === 1 ? 'femaleShirtStyle'
    : selection?.id === 'hair' && (appearance.hairSet === 2 || appearance.bodyType === 1) ? 'femaleHairStyle' : selection?.control;
  function selectPart(part:BodyPart) {
    setSelection({...part}); setTab(part.tab); if(part.side) setSide(part.side);
    tabsScroll.current?.scrollTo({x:Math.max(0,(tabPositions.current[part.tab] ?? 0)-12),animated:true});
  }
  useEffect(()=>{
    if(!selectedControl) return;
    const frame=requestAnimationFrame(()=>optionsScroll.current?.scrollTo({y:optionPositions.current[selectedControl] ?? 0,animated:true}));
    return ()=>cancelAnimationFrame(frame);
  },[selection,selectedControl,tab,side]);
  const wide = width >= 850;
  function replay(id: number) { if (!canPlayAction(appearance, id)) return; setAction(a => ({ id, sequence: a.sequence + 1 })); }
  return <View style={s.content}>
    <View style={s.header}><Button title="Back" onPress={onBack} /><Text style={s.heading}>Character editor</Text>
      <Button title="Reset" onPress={() => { setAppearance({ ...defaultAppearance }); replay(0); }} /></View>
    <View style={[s.editor, wide && s.row]}>
      <View style={[s.stage, wide ? { flex: 1 } : { height: '47%' }]}>
        <ImageBackground source={location === 0 ? require("./assets/scene/bg1.webp") : require("./assets/scene/hollywood-hills-mansion-backyard.webp")} style={StyleSheet.absoluteFill} />
        <View style={[s.characterFrame, { transform: [{ scaleX: facing }, { scale: face ? 2.1 : 1 }, { translateY: face ? 110 : 0 }] }]}>
          <View style={s.fill}>
            <Character appearance={appearance} action={tab === 'Actions' ? action : {id:0,sequence:action.sequence}} style={s.fill} />
            {tab !== 'Actions' && <BodyPartPicker onSelect={selectPart} selected={selection?.id} />}
          </View>
        </View>
        <View style={s.stageTools}><Button title={face ? 'Full body' : 'Face'} onPress={() => setFace(v => !v)} />
          <Button title="Location" onPress={() => setLocation(v => 1-v)} />
          <Button title="Turn" onPress={() => setFacing(v => -v)} />
          <Button title="Replay" onPress={() => { setTab('Actions'); replay(action.id); }} /></View>
        <Text style={s.actionName}>{tab === 'Actions' ? actions[action.id] : selection ? `Editing ${selection.label.toLowerCase()}` : 'Tap a body part to edit'}</Text>
      </View>
      <View style={[s.panel, wide && { width: 390 }]}>
        <View style={{ paddingHorizontal: 12, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button title="Generate random character" onPress={() => {
            setAppearance(generateRandomCharacter()); setSelection(null); replay(0);
          }} />
          <Button title={copyMessage==='Copied'?'Copied!':'Copy props'} onPress={copyProps} />
        </View>
        {!!copyFallback&&<View style={{padding:12}}><Text>{copyMessage}</Text><TextInput multiline selectTextOnFocus value={copyFallback} style={{height:100,backgroundColor:'#fff',padding:8}}/></View>}
        <View><ScrollView ref={tabsScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
          {[...controlGroups, 'Actions'].map(t => <View key={t} onLayout={e=>{tabPositions.current[t]=e.nativeEvent.layout.x;}}><Button title={t} selected={t === tab} onPress={() => { setSelection(null); setTab(t); }} /></View>)}
        </ScrollView></View>
        {(tab === 'Sleeves' || tab === 'Legs & shoes') && <View style={[s.row, {gap: 8, paddingHorizontal: 16}]}>{['front', 'back'].map(value => <Button key={value} title={value === 'front' ? 'Front side' : 'Back side'} selected={side === value} onPress={() => setSide(value)} />)}</View>}
        <ScrollView ref={optionsScroll} contentContainerStyle={s.options}>
          {stationaryPerformance(appearance.musicMode) && <Text style={s.label}>This performance stays in place. Choose a handheld or headset microphone to walk, run or dance.</Text>}
          {tab === 'Actions' ? actions.map((name: string, id: number) => [3, 15, 20].includes(id) ? null : <Button key={id} title={name} selected={action.id === id} disabled={!canPlayAction(appearance, id)} onPress={() => replay(id)} />)
            : editorControls(appearance, tab, side).map(c => ({...c,options:c.options.filter(o=>!storyMode||storyOptionAllowed(appearance,c.name,o.value))})).map(c => {
              const index = Math.max(0, c.options.findIndex(o => o.value === c.value));
              const option = c.options[index];
              const change = (step: number) => {
                const value = c.options[(index + step + c.options.length) % c.options.length].value;
                const next=changeAppearance(appearance,c.name,value);
                setAppearance(storyMode?storyAppearance(next):next);
                if (c.name === "musicMode" && stationaryPerformance(value)) replay(0);
              };
              return <View key={c.name} style={[s.option, selectedControl===c.name && {borderColor:'#fa7dac',borderWidth:1}]}
                onLayout={e=>{optionPositions.current[c.name]=e.nativeEvent.layout.y;
                  if(selectedControl===c.name) optionsScroll.current?.scrollTo({y:e.nativeEvent.layout.y,animated:true});}}>
                <View style={[s.row, { alignItems: 'center', justifyContent: 'space-between', gap: 8 }]}>
                  <Text style={s.label}>{c.label}</Text>
                  {/^(front|back)(SleeveStyle|ArmStyle|ThighStyle|ShinStyle)$/.test(c.name) &&
                    <Button title="Copy to other" label={`Copy ${c.label.replace(' type', '').toLowerCase()} to ${side === 'front' ? 'back' : 'front'} side`}
                      onPress={() => setAppearance(copyLimbToOther(appearance, c.name))} />}
                </View>
                <View style={s.stepper}>
                  <Button title="−" label={`Previous ${c.label}`} onPress={() => change(-1)} />
                  <View style={s.optionValue}><Text style={s.value}>{option.value}</Text>
                    <Text numberOfLines={2} style={s.optionLabel}>{option.label}</Text></View>
                  <Button title="+" label={`Next ${c.label}`} onPress={() => change(1)} />
                </View>
              </View>;
            })}
        </ScrollView>
      </View>
    </View>
  </View>;
}

export function Chapter({ onExit }: { onExit: () => void }) {
  const [{ maya, jordan }] = useState(() => generateStoryCast());
  const [lineIndex, setLineIndex] = useState(0);
  const sequence = lineIndex;
  const line = chapterOneLines[lineIndex];
  return <View style={s.content}>
    <View style={s.header}><Button title="Exit" onPress={onExit} /><Text style={s.heading}>A Meeting on the Block</Text></View>
    <ImageBackground source={require("./assets/scene/bg1.webp")} style={s.storyStage}>
      <Character appearance={maya} action={{ id: line.focus === 'left' ? line.action : 1, sequence }} style={s.storyActor} />
      <View style={[s.storyActor, { transform: [{ scaleX: -1 }] }]}>
        <Character appearance={jordan} action={{ id: line.focus === 'right' ? line.action : 1, sequence }} style={s.fill} />
      </View>
    </ImageBackground>
    <View style={s.dialog}>
      <Text style={s.eyebrow}>{line.speaker}</Text><Text style={s.dialogText}>{line.message}</Text>
      <Button title={lineIndex === chapterOneLines.length - 1 ? 'End scene' : 'Continue'}
        onPress={() => lineIndex === chapterOneLines.length - 1 ? onExit() : setLineIndex(i => i + 1)} />
    </View>
  </View>;
}

function Button({ title, label, onPress, selected = false, disabled = false }: { title: string; label?: string; onPress: () => void; selected?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} disabled={disabled} accessibilityState={{ selected, disabled }}
    onPress={onPress} style={({ pressed }) => [s.button, disabled && { opacity: .35 }, selected && s.selected, pressed && { opacity: .65 }]}>
    <Text style={s.buttonText}>{title}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  app: { flex: 1 }, content: { flex: 1, paddingTop: 48 }, fill: { flex: 1 }, row: { flexDirection: 'row' },
  menu: { flex: 1, justifyContent: 'center', padding: 30, maxWidth: 660, width: '100%', alignSelf: 'center', gap: 18 },
  eyebrow: { color: '#fa8cb6', fontSize: 12, fontWeight: '800', letterSpacing: 2 }, title: { color: '#fff3fa', fontSize: 44, fontWeight: '800' },
  subtitle: { color: '#c3bacd', fontSize: 15, lineHeight: 22 }, card: { padding: 24, gap: 8, borderRadius: 20, borderWidth: 1, borderColor: '#82516f', backgroundColor: '#36263f' },
  cardTitle: { color: '#fff5fa', fontSize: 23, fontWeight: '700' }, header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 14 },
  heading: { flex: 1, color: '#fff0f7', fontSize: 18, fontWeight: '700' }, editor: { flex: 1 }, stage: { overflow: 'hidden', minHeight: 200, backgroundColor: '#1d2633' },
  stageGlow: { position: 'absolute', width: '85%', height: '65%', borderRadius: 200, backgroundColor: '#283745', alignSelf: 'center', top: '16%' },
  characterFrame: { flex: 1, paddingTop: 12, paddingBottom: 48 }, stageTools: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 8 },
  actionName: { position: 'absolute', top: 12, left: 16, color: '#c1c7d4', fontSize: 12 }, panel: { flex: 1, backgroundColor: '#15141f' },
  tabs: { gap: 8, padding: 12 }, options: { padding: 16, gap: 12, paddingBottom: 36 }, option: { padding: 14, gap: 9, borderRadius: 14, backgroundColor: '#242231' },
  label: { color: '#e3d7e8', fontSize: 13, fontWeight: '600' }, stepper: { flexDirection: 'row', gap: 12, alignItems: 'center' }, optionValue: { flex: 1, alignItems: 'center' },
  value: { color: '#fff', fontWeight: '800', fontSize: 19 }, optionLabel: { color: '#b9adbf', fontSize: 11, textAlign: 'center', marginTop: 3 },
  button: { backgroundColor: '#353042', borderColor: '#584759', borderWidth: 1, borderRadius: 11, paddingHorizontal: 15, paddingVertical: 11, minWidth: 42, alignItems: 'center' },
  selected: { backgroundColor: '#854664', borderColor: '#f798bf' }, buttonText: { color: '#fff3fa', fontSize: 13, fontWeight: '600' },
  storyStage: { flex: 1, flexDirection: 'row', backgroundColor: '#253443' }, storyActor: { width: '50%', height: '100%' },
  dialog: { padding: 24, gap: 18, backgroundColor: '#211b2c', borderTopWidth: 1, borderTopColor: '#64445b' }, dialogText: { color: '#fff3fa', fontSize: 18, lineHeight: 28 },
});
