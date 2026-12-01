import {useSyncExternalStore} from 'react';
import {subscribeLanguage,getLanguage} from './index.mjs';
export function useLanguage(){return useSyncExternalStore(subscribeLanguage,getLanguage,getLanguage);}
