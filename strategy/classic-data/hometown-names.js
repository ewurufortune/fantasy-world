// Classic mode: names for the people from your backstory (classic-data/hometown.js). Each save draws its own cast from
// these lists, and no first name, last name or nickname is used twice in one save, so a mom, a cousin and an old friend
// never share a name. None of these overlap the handout strangers' names (handouts.js), so a stranger asking for money
// can't be mistaken for someone from home. Tests check both rules.

// [0] men, [1] women.
export const HOME_FIRST=[
 [
  'Aaron','Abdul','Adebayo','Ahmed','Alonzo','Alvin','Ambrose','Amos','Anselm','Antoine','Archie','Armando','Arturo','Augustin','Barrett',
  'Bartholomew','Benny','Bernard','Bertram','Boyd','Brennan','Bruno','Byron','Cedric','Chester','Clarence','Clayton','Cliff','Clyde','Colby',
  'Cornelius','Curtis','Cyrus','Dale','Dalton','Damien','Darius','Dashawn','Dempsey','Desmond','Dewayne','Dexter','Dominic','Donnell','Dorian',
  'Duane','Dwight','Earl','Edgar','Efrain','Elijah','Elmer','Emeka','Emmett','Enzo','Ernesto','Errol','Eugene','Everett','Ezekiel',
  'Fabian','Felipe','Floyd','Forrest','Francis','Frankie','Garrett','Gideon','Gilbert','Gordon','Grady','Gus','Hakeem','Harlan','Harold',
  'Hector','Herman','Horace','Ignacio','Irving','Isaiah','Ismael','Jabari','Jace','Jarrell','Jasper','Jerome','Jethro','Joaquin','Julius',
  'Kareem','Keegan','Kendrick','Kenji','Kofi','Lamar','Lance','Laszlo','Lavell','Leland','Leonard','Lionel','Lloyd','Lonnie','Lowell',
  'Lucius','Mack','Malcolm','Mario','Marvin','Maurice','Maxwell','Mel','Micah','Milo','Mitchell','Montrell','Moses','Murray','Nestor',
  'Nico','Norman','Obadiah','Odell','Omari','Orlando','Oscar','Otis','Pablo','Percy','Quentin','Rafael','Raheem','Ramon','Randall',
  'Reggie','Reuben','Rhett','Roland','Roman','Roscoe','Rudy','Rufus','Russell','Santino','Saul','Sergio','Silas','Solomon','Stanley',
  'Sterling','Tavon','Terrell','Thaddeus','Theo','Tobias','Tremaine','Tyrell','Ulysses','Vernon','Virgil','Wade','Walter','Warren','Wendell',
  'Wesley','Wilbur','Winston','Xavier','Yusuf','Zachariah','Zeke',
 ],
 [
  'Abigail','Adaeze','Adele','Agnes','Aisha','Alberta','Alma','Althea','Amara','Amelia','Annette','Antonia','Arlene','Astrid','Aurelia',
  'Bernadette','Beryl','Bettina','Beverly','Blanca','Bonnie','Candace','Carmen','Cassandra','Celeste','Charmaine','Cheryl','Cleo','Constance','Corinne',
  'Dahlia','Daisy','Deborah','Delphine','Denise','Dolores','Dominique','Doreen','Dorothy','Ebony','Edith','Eleanor','Elodie','Eloise','Esperanza',
  'Estelle','Eunice','Evangeline','Faith','Felicia','Fiona','Florence','Francine','Gabriela','Georgia','Geraldine','Gloria','Greta','Gwendolyn','Harriet',
  'Hazel','Hortense','Imani','Ingrid','Irene','Iris','Ivy','Jacqueline','Janelle','Jeanette','Josephine','Juanita','Judith','Juliet','June',
  'Kendra','LaToya','Latrice','Lavinia','Leona','Letitia','Lillian','Loretta','Lorraine','Lucinda','Lydia','Mabel','Madeline','Magnolia','Marguerite',
  'Marisol','Marlene','Matilda','Maxine','Mercedes','Mildred','Minnie','Miriam','Nadine','Naomi','Nell','Noreen','Octavia','Odessa','Olive',
  'Opal','Ophelia','Paloma','Patrice','Pearl','Penelope','Petra','Philippa','Precious','Priscilla','Quiana','Ramona','Regina','Renee','Rhonda',
  'Roberta','Rochelle','Rosalind','Roxanne','Ruby','Sabrina','Selma','Serafina','Shanice','Sheila','Simone','Sonia','Stella','Sunita','Sylvia',
  'Tabitha','Tamsin','Theodora','Valencia','Velma','Veronica','Viola','Vivian','Wanda','Wilhelmina','Winifred','Yolanda','Yvette','Zelda','Zora',
 ],
];

export const HOME_LAST=[
 'Abernethy','Achebe','Adeyemi','Albright','Alvarado','Ambrose','Ashford','Atwood','Baptiste','Barksdale','Beaumont','Bellweather','Blackwood','Boateng','Bracken',
 'Brannigan','Brightwater','Bustamante','Calloway','Carmichael','Castellanos','Chambers','Chen','Cisneros','Coleridge','Cortez','Crenshaw','Culpepper','Dalrymple','Danforth',
 'Delacroix','Desrosiers','Dominguez','Dorsey','Drummond','Duchamp','Eastwood','Ellington','Esposito','Etheridge','Everhart','Fairweather','Farrow','Fenwick','Figueroa',
 'Finch','Fitzgerald','Fontaine','Galloway','Garnett','Gentry','Goldberg','Granger','Grimaldi','Guerrero','Haddad','Halloran','Hargrove','Hawthorne','Hendricks',
 'Hinojosa','Holiday','Ibarra','Iwu','Jaramillo','Jefferson','Kaminski','Kavanagh','Kincaid','Kingsley','Lachance','Langford','Larkin','Leblanc','Lindqvist',
 'Lockhart','Lombardi','Macintyre','Maldonado','Marchetti','Mbeki','McAllister','Mercado','Merriweather','Montague','Moreau','Nakamura','Navarro','Nightingale','Nwosu',
 'Oduya','Oyelaran','Pacheco','Palmer','Pemberton','Pettigrew','Quintero','Rafferty','Ramsey','Ravenscroft','Redmond','Rosario','Rutherford','Salazar','Santiago',
 'Seabrook','Shackleford','Silverman','Singleton','Soto','Stanhope','Sterling','Sutherland','Talbot','Tavares','Thibodeaux','Thornbury','Underwood','Valdez','Vance',
 'Villanueva','Wainwright','Washington','Whitfield','Wilder','Winslow','Woodard','Yarborough','Yeboah','Zamora','Zimmerman',
];

// Street names for the friends who stayed on the block.
export const BLOCK_NICKS=[
 'Smoke','Peanut','Boogie','Tank','Lil Tee','Junebug','Biscuit','Scooter','Nephew','Bam','Shooter','Pooh','Cash','Ghost','Ducky',
 'Pumpkin','Man-Man','Lil Ray','Fats','Bones','Spider','Cuz','Tiny','Big Mike','Rico','Whistle','Stack','Chino','Bandit','Trey Deuce',
 'Sleepy','Mookie','Lil Bit','Champ','Dough','Blue','Ace','Nine','Snoop','Truck',
];
// Online names for the people you met on the internet.
export const ONLINE_HANDLES=[
 'lilvapor','kxngrio','808ghost','yungsaturn','saucegod99','vinylvamp','lofilena','glitchbby','neonbrooks','prodbyflux','moonrocklou','skrrtmonk',
 'bassheadbex','teddyfm','crunchwrap.wav','sadboysunny','cloudfrog','juicebox_jay','velvetmic','pixelpapi','dripcoast','honeyhaze','zinebaby','ramenrapper',
 'bluemoth','staticsue','oddkidkai','gloomgirl','snackwave','mintytunes','lowkeyleo','fizzpop','echochamber','rainydaze','tapedeck_t','soggycereal',
];
