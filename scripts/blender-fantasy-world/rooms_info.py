"""Each Fantasy World room's name (as the place is called), who stands with you, the prop layers nearer the camera than
the two of you, and three lines. Franchise characters are spoken of; the people you talk to are our own locals."""

ROOM_INFO = {
    'fw-winterfell': ('Winterfell', 'Master-at-arms', [], [
        'Snow on the training yard again. The Great Hall fire has been going since dawn.',
        'Arya Stark had the yard to herself at sunrise. Nobody wanted a turn after her.',
        'Then I take a blade from the rack and give the hall something to talk about.']),
    'fw-castleblack': ('Castle Black', 'Steward', [], [
        'Stew and black bread. The cook swears it is mutton.',
        'Samwell Tarly reads in that corner every night until the candles go out.',
        'Eat. The Wall does not get any warmer on an empty stomach.']),
    'fw-kingslanding': ("King's Landing", 'Smith', [], [
        'Every blade on the Street of Steel is spoken for before it cools.',
        'Hal says the Red Keep sent for twenty swords this week alone.',
        'Then make the twenty-first mine, and make it sing.']),
    'fw-minastirith': ('Minas Tirith', 'Gate guard', [], [
        'Corin of the Citadel guard. Speak softly in the Court of the Fountain.',
        'The White Tree has stood here longer than any of the kings.',
        'Then it has seen bigger deeds than mine. It will see one more.']),
    'fw-rivendell': ('Rivendell', 'Elven scribe', [], [
        'The Hall of Fire opens at dusk. Elrond does not like the songs to start late.',
        'You can hear the falls from every room in the house.',
        'Write this one down, then. The bards will want it word for word.']),
    'fw-hobbiton': ('Hobbiton', 'Innkeeper', [], [
        'A pint of the Green Dragon best, and mind the low beam.',
        'Bilbo Baggins paid for the whole room last birthday. Twice.',
        'Then the next round is on me, and the story is too.']),
    'fw-bree': ('Bree', 'Barmaid', [], [
        'Wren, at your service. Barliman says your room is paid to the end of the week.',
        'There is a ranger in the corner who has not touched his ale.',
        'Let him watch. Every tale I tell starts at this bar.']),
    'fw-hogwarts': ('Hogwarts', 'Prefect', [], [
        'The candles stay up all on their own. Do not ask how, just do not stand under one.',
        'Headmistress McGonagall wants the hall cleared before the feast.',
        'One deed in the Great Hall first. The portraits could use the gossip.']),
    'fw-hogsmeade': ('Hogsmeade', 'Barman', [], [
        'Two butterbeers, warm, and a seat by the fire.',
        'Madam Rosmerta says the snow will close the high road by nightfall.',
        'Good. A full pub on a snowed-in night is the best crowd there is.']),
    'fw-novigrad': ('Novigrad', 'Flower seller', [], [
        'Maera sells the best roses in Hierarch Square. Ask anyone.',
        'The notice board has three new contracts since this morning.',
        'Read them out loud. Half the square will follow us to see how it ends.']),
    'fw-kaermorhen': ('Kaer Morhen', 'Sword master', [], [
        'The logs swing faster than any drowner. Stay on your feet.',
        'Vesemir ran this yard for a hundred winters.',
        'Then a hundred and first will not hurt it. Swing the log.']),
    'fw-cairparavel': ('Cair Paravel', 'Herald', [], [
        'Four thrones, one hall and the whole Eastern Sea out of the arches.',
        'The Pevensies hold court here when the tide is up.',
        'Announce me, then. Loudly.']),
    'fw-lanternwaste': ('The Lantern Waste', 'Woodcutter', [], [
        'Nobody knows who lit the lamp first. It has never once gone out.',
        'Mr. Tumnus lives in the cave past the third fir.',
        'Then we walk to the lamp and tell the wood a story.']),
    'fw-mountdoom': ('Mount Doom', 'Guide', [], [
        'The ash is hot underfoot. Do not stop on the slope for long.',
        'The doorway up there is the Sammath Naur. Nobody goes in twice.',
        'One step at a time, then. The bards can sing the rest.']),
    'sl-club': ('The Chameleon', 'Host', [], [
        'Dandelion has the stage at nine, Priscilla after.',
        'The Gwent table is for fun only. Nobody plays for coin in here.',
        'Then deal me in, and save me a song.']),
    'sl-arsht': ('The Tourney Grounds', 'Squire', [], [
        'The stands are full and the lists are raked.',
        'The Tourney of the Hand draws every knight in Westeros.',
        'Then hand me a lance and point me at the barrier.']),
    'gl-setup': ('Your room at The Prancing Pony', 'Wren', [], [
        'Wren brought the candle up. The yard is full of travellers tonight.',
        'Write your letters, then rest. Tomorrow is a long road.',
        'One more tale for the bards first. Then sleep.']),
    'sl-court': ('The Small Council Chamber', 'Clerk of the council', [], [
        'The council sits within the hour. Mind where you stand.',
        'Tyrion Lannister has read your charges twice already.',
        'Then let him read my answer once.']),
    'sl-police': ("The Gold Cloaks' Barracks", 'Gold cloak', [], [
        'Name, and what you were doing in Flea Bottom after curfew.',
        'The commander wants the paperwork before the bells.',
        'Write it down, then. I have nothing to hide.']),
    'sl-yacht': ('Your ship at the Grey Havens', 'Mariner', [], [
        'Círdan built her himself. She has never once taken on water.',
        'The tide turns at sunset. The Havens are quiet then.',
        'Then we sail with it, and let the shore watch us go.']),
    # The Realms' extra rooms (realm_rooms.py): where the old red carpets, studios, offices and cells now play.
    'fw-procession': ("The Processional Way", 'Herald', [], [
        'The whole of King\'s Landing has come out to line the road up Aegon\'s High Hill today.',
        'They have thrown petals all the way from the Mud Gate to the Red Keep, and the gold cloaks can barely hold them back.',
        'Then walk slowly. They came all this way to see us, so let them get a good look.']),
    'fw-royalbox': ("The Royal Stand", "King's steward", [], [
        'The king\'s seat is in the middle and every lord in the stands is watching it.',
        'When the herald calls your name, step up to the lectern and speak loud enough for the back rows.',
        'I will. Ten thousand people came to the Tourney Grounds today, and I want every one of them to hear me.']),
    'fw-pavilion': ("Your pavilion at the Tourney Grounds", 'Squire', [], [
        'Your armour is polished and your lance is waiting by the flap.',
        'Ser Loras Tyrell is riding in the next tilt, so the stands outside are already packed.',
        'Good. Strap me in. When I come out of this tent, I want them already shouting.']),
    'fw-feasthall': ("The Feast Hall of the Red Keep", 'Steward', [], [
        'Three hundred guests, two roast boars and the Arbor gold is already running low.',
        'Lady Olenna Tyrell has asked to be seated where she can see everyone who comes in.',
        'Then seat me where she can see me too. Tonight I want the whole hall talking about us.']),
    'fw-dungeon': ("The Black Cells", 'Gaoler', [], [
        'Welcome to the black cells under the Red Keep. Nobody gets a window down here.',
        'Lord Varys knows you are here, which is either very good news for you or very bad.',
        'Then send word to him. I will not be down here long enough to learn your name.']),
    'fw-keepsteps': ("The steps of the Red Keep", 'Gold cloak', [], [
        'Half the city is crowded at the foot of the steps, waiting to hear what you have to say.',
        'The Hand is watching from the window above the great door, so choose your words carefully.',
        'Let him watch. I am going to say it once, plainly, and the whole of King\'s Landing will remember it.']),
    'fw-market': ("The Fishmonger's Square", 'Fishwife', [], [
        'Mags has the best eels in King\'s Landing, and she will tell you so herself.',
        'Every tale in this city goes round the Fishmonger\'s Square before it reaches the Red Keep.',
        'Then this is the right place to start one. Let me buy a pie and talk to the stalls.']),
    'fw-study': ("A maester's study at the Citadel", 'Archmaester', [], [
        'Archmaester Ebrose keeps this room. Please touch nothing with ink on your fingers.',
        'Every letter in the Realms is copied here before the ravens take it, and every ledger is kept in these racks.',
        'Then let us write this one properly. I want it on the record, signed and sealed.']),
    'fw-musicroom': ("Dandelion's music room above The Chameleon", 'Lute player', [], [
        'Dandelion wrote half his ballads in this room, and he made us all swear never to tell which half.',
        'Priscilla left her lute tuned for you. She says the new song needs a second voice.',
        'Then give me the first verse and we will play it until it is ready for the stage downstairs.']),
    'fw-bedchamber': ("A guest chamber in Maegor's Holdfast", 'Chambermaid', [], [
        'The fire is lit and fresh linen is on the bed. The queen\'s own guests sleep in this chamber.',
        'Supper will be sent up within the hour, and nobody will disturb you until the morning bells.',
        'Good. After the week I have had, I mean to sleep until the bells ring twice.']),
    'fw-stables': ("The King's Stables", 'Stablemaster', [], [
        'Your horse is shod, the cart is loaded and the road east is dry for once.',
        'The farrier says the grey threw a shoe on the Kingsroad, but he has fixed it for you.',
        'Then saddle him up. I want to be through the Lion Gate before the sun is any higher.']),
    'fw-kitchen': ("The kitchens at Winterfell", 'Cook', [], [
        'Gage has had the spit turning since dawn, so mind the fire and keep your hands off the bread.',
        'Lady Catelyn wants the feast laid out before the riders come back from the wolfswood.',
        'Then give me a knife and an apron. I will have the table ready before the horns sound.']),
    'fw-godswood': ("The godswood at Winterfell", 'Old Nan', [], [
        'The heart tree has watched over Winterfell longer than there have been Starks.',
        'People come here when they want to make a promise they cannot take back.',
        'Then this is where I will make mine, in front of the old gods and the black pool.']),
}
