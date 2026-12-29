// The old fixed sign is only used to resume unfinished rounds from older saves.
// These are difficulty ratings for this game, not official battle stats.
const roster = [
  null,
  ['Bulbasaur', 1, '+', 'meadow'], // 001
  ['Ivysaur', 2, '−', 'meadow'], // 002
  ['Venusaur', 4, '×', 'meadow'], // 003
  ['Charmander', 1, '×', 'ridge'], // 004
  ['Charmeleon', 2, '×', 'ridge'], // 005
  ['Charizard', 4, '÷', 'ridge', true], // 006
  ['Squirtle', 1, '−', 'pond'], // 007
  ['Wartortle', 2, '÷', 'pond'], // 008
  ['Blastoise', 4, '×', 'pond'], // 009
  ['Caterpie', 1, '+', 'meadow'], // 010
  ['Metapod', 1, '−', 'meadow'], // 011
  ['Butterfree', 3, '+', 'meadow', true], // 012
  ['Weedle', 1, '+', 'meadow'], // 013
  ['Kakuna', 1, '−', 'meadow'], // 014
  ['Beedrill', 3, '−', 'meadow', true], // 015
  ['Pidgey', 1, '+', 'meadow', true], // 016
  ['Pidgeotto', 2, '−', 'meadow', true], // 017
  ['Pidgeot', 3, '×', 'meadow', true], // 018
  ['Rattata', 1, '−', 'meadow'], // 019
  ['Raticate', 3, '+', 'meadow'], // 020
  ['Spearow', 1, '+', 'oasis', true], // 021
  ['Fearow', 3, '÷', 'oasis', true], // 022
  ['Ekans', 1, '−', 'oasis'], // 023
  ['Arbok', 3, '−', 'oasis'], // 024
  ['Pikachu', 1, '+', 'meadow'], // 025
  ['Raichu', 3, '×', 'meadow'], // 026
  ['Sandshrew', 1, '−', 'oasis'], // 027
  ['Sandslash', 3, '+', 'oasis'], // 028
  ['Nidoran♀', 1, '+', 'meadow'], // 029
  ['Nidorina', 2, '×', 'meadow'], // 030
  ['Nidoqueen', 3, '÷', 'meadow'], // 031
  ['Nidoran♂', 1, '−', 'meadow'], // 032
  ['Nidorino', 2, '÷', 'meadow'], // 033
  ['Nidoking', 3, '×', 'meadow'], // 034
  ['Clefairy', 2, '+', 'ridge'], // 035
  ['Clefable', 3, '−', 'ridge'], // 036
  ['Vulpix', 2, '×', 'meadow'], // 037
  ['Ninetales', 3, '÷', 'meadow'], // 038
  ['Jigglypuff', 1, '+', 'meadow'], // 039
  ['Wigglytuff', 3, '+', 'meadow'], // 040
  ['Zubat', 1, '−', 'ridge', true], // 041
  ['Golbat', 3, '×', 'ridge', true], // 042
  ['Oddish', 1, '+', 'meadow'], // 043
  ['Gloom', 2, '−', 'meadow'], // 044
  ['Vileplume', 3, '÷', 'meadow'], // 045
  ['Paras', 1, '−', 'meadow'], // 046
  ['Parasect', 3, '+', 'meadow'], // 047
  ['Venonat', 1, '×', 'meadow'], // 048
  ['Venomoth', 3, '−', 'meadow', true], // 049
  ['Diglett', 1, '+', 'oasis'], // 050
  ['Dugtrio', 3, '×', 'oasis'], // 051
  ['Meowth', 1, '−', 'oasis'], // 052
  ['Persian', 3, '÷', 'oasis'], // 053
  ['Psyduck', 1, '+', 'pond'], // 054
  ['Golduck', 3, '×', 'pond'], // 055
  ['Mankey', 1, '−', 'oasis'], // 056
  ['Primeape', 3, '+', 'oasis'], // 057
  ['Growlithe', 2, '+', 'meadow'], // 058
  ['Arcanine', 4, '−', 'meadow'], // 059
  ['Poliwag', 1, '×', 'pond'], // 060
  ['Poliwhirl', 2, '−', 'pond'], // 061
  ['Poliwrath', 3, '÷', 'pond'], // 062
  ['Abra', 1, '÷', 'ridge'], // 063
  ['Kadabra', 2, '×', 'ridge'], // 064
  ['Alakazam', 4, '÷', 'ridge'], // 065
  ['Machop', 1, '+', 'ridge'], // 066
  ['Machoke', 2, '−', 'ridge'], // 067
  ['Machamp', 3, '×', 'ridge'], // 068
  ['Bellsprout', 1, '+', 'meadow'], // 069
  ['Weepinbell', 2, '÷', 'meadow'], // 070
  ['Victreebel', 3, '−', 'meadow'], // 071
  ['Tentacool', 1, '−', 'pond'], // 072
  ['Tentacruel', 3, '×', 'pond'], // 073
  ['Geodude', 1, '+', 'ridge'], // 074
  ['Graveler', 2, '×', 'ridge'], // 075
  ['Golem', 3, '÷', 'ridge'], // 076
  ['Ponyta', 2, '÷', 'meadow'], // 077
  ['Rapidash', 3, '−', 'meadow'], // 078
  ['Slowpoke', 1, '+', 'pond'], // 079
  ['Slowbro', 3, '+', 'pond'], // 080
  ['Magnemite', 1, '×', 'ridge', true], // 081
  ['Magneton', 3, '÷', 'ridge', true], // 082
  ['Farfetch’d', 2, '−', 'meadow', true], // 083
  ['Doduo', 1, '×', 'oasis'], // 084
  ['Dodrio', 3, '×', 'oasis'], // 085
  ['Seel', 1, '+', 'pond'], // 086
  ['Dewgong', 3, '÷', 'pond'], // 087
  ['Grimer', 1, '−', 'ridge'], // 088
  ['Muk', 3, '+', 'ridge'], // 089
  ['Shellder', 1, '÷', 'pond'], // 090
  ['Cloyster', 3, '×', 'pond'], // 091
  ['Gastly', 1, '−', 'ridge', true], // 092
  ['Haunter', 2, '×', 'ridge', true], // 093
  ['Gengar', 4, '÷', 'ridge', true], // 094
  ['Onix', 2, '÷', 'ridge'], // 095
  ['Drowzee', 1, '+', 'oasis'], // 096
  ['Hypno', 3, '−', 'oasis'], // 097
  ['Krabby', 1, '−', 'pond'], // 098
  ['Kingler', 3, '+', 'pond'], // 099
  ['Voltorb', 1, '×', 'ridge'], // 100
  ['Electrode', 3, '−', 'ridge'], // 101
  ['Exeggcute', 1, '÷', 'oasis'], // 102
  ['Exeggutor', 3, '×', 'oasis'], // 103
  ['Cubone', 1, '−', 'oasis'], // 104
  ['Marowak', 3, '+', 'oasis'], // 105
  ['Hitmonlee', 3, '×', 'ridge'], // 106
  ['Hitmonchan', 3, '÷', 'ridge'], // 107
  ['Lickitung', 2, '+', 'meadow'], // 108
  ['Koffing', 1, '÷', 'ridge', true], // 109
  ['Weezing', 3, '−', 'ridge', true], // 110
  ['Rhyhorn', 2, '+', 'oasis'], // 111
  ['Rhydon', 3, '×', 'oasis'], // 112
  ['Chansey', 2, '÷', 'meadow'], // 113
  ['Tangela', 2, '−', 'meadow'], // 114
  ['Kangaskhan', 3, '+', 'oasis'], // 115
  ['Horsea', 1, '+', 'pond'], // 116
  ['Seadra', 3, '−', 'pond'], // 117
  ['Goldeen', 1, '−', 'pond'], // 118
  ['Seaking', 3, '+', 'pond'], // 119
  ['Staryu', 1, '×', 'pond'], // 120
  ['Starmie', 3, '÷', 'pond'], // 121
  ['Mr. Mime', 3, '−', 'meadow'], // 122
  ['Scyther', 3, '×', 'meadow', true], // 123
  ['Jynx', 3, '÷', 'ridge'], // 124
  ['Electabuzz', 3, '+', 'ridge'], // 125
  ['Magmar', 3, '×', 'ridge'], // 126
  ['Pinsir', 3, '−', 'meadow'], // 127
  ['Tauros', 3, '÷', 'oasis'], // 128
  ['Magikarp', 1, '+', 'pond'], // 129
  ['Gyarados', 4, '÷', 'pond'], // 130
  ['Lapras', 4, '+', 'pond'], // 131
  ['Ditto', 2, '÷', 'meadow'], // 132
  ['Eevee', 1, '−', 'meadow'], // 133
  ['Vaporeon', 3, '÷', 'pond'], // 134
  ['Jolteon', 3, '×', 'oasis'], // 135
  ['Flareon', 3, '−', 'ridge'], // 136
  ['Porygon', 2, '×', 'ridge', true], // 137
  ['Omanyte', 2, '+', 'pond'], // 138
  ['Omastar', 3, '−', 'pond'], // 139
  ['Kabuto', 2, '−', 'pond'], // 140
  ['Kabutops', 3, '×', 'pond'], // 141
  ['Aerodactyl', 3, '÷', 'ridge', true], // 142
  ['Snorlax', 4, '+', 'meadow'], // 143
  ['Articuno', 4, '−', 'pond', true], // 144
  ['Zapdos', 4, '×', 'oasis', true], // 145
  ['Moltres', 4, '÷', 'ridge', true], // 146
  ['Dratini', 1, '÷', 'pond'], // 147
  ['Dragonair', 2, '×', 'pond'], // 148
  ['Dragonite', 4, '×', 'pond', true], // 149
  ['Mewtwo', 4, '÷', 'ridge', true], // 150
  ['Mew', 4, '×', 'meadow', true], // 151
];
export const profiles = roster.map(row => {
  if (!row) return null;
  const [name, tier, legacyOp, home, flies = false] = row;
  return {name, tier, legacyOp, home, flies, hearts:tier >= 3 ? 3 : 2, limit:[10,20,50,100][tier-1]};
});
export const species = profiles.map(profile => profile?.name ?? '—');
export const total = species.length - 1;
export const hearts = id => profiles[id].hearts;
