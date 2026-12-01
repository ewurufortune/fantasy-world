import {forwardRef,type ComponentRef} from 'react';
import {TextInput,type TextInputProps} from 'react-native';
import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';
/** Translate hints, never the player's typed text. */
export default forwardRef<ComponentRef<typeof TextInput>,TextInputProps>(function LocalizedTextInput({placeholder,accessibilityLabel,...props},ref){useLanguage();return <TextInput ref={ref} {...props} placeholder={placeholder?t(placeholder):undefined} accessibilityLabel={accessibilityLabel?t(accessibilityLabel):undefined}/>;});
