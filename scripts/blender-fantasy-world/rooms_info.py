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
}
