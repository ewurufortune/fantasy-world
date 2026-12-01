import {createContext,useContext} from 'react';

/** The show on where a picture is taken: the place screen it's on, or the frame playing. Walls read it (event-walls). */
export type Show={event:string|null;venue:string|null};
export const ShowContext=createContext<Show>({event:null,venue:null});
export const useShow=()=>useContext(ShowContext);
