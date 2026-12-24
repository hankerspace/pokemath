import type { Kind } from './game.ts'

// French names from PokéAPI. The effects are original to Pokémath.
const effects = {
  'Écras’Face': 'punch', 'Poing Karaté': 'punch', 'Torgnoles': 'punch', 'Poing Comète': 'punch', 'Ultimapoing': 'punch', 'Poing Feu': 'punch', 'Poing Glace': 'punch', 'Poing Éclair': 'punch',
  'Double Pied': 'kick', 'Balayage': 'kick', 'Pied Voltige': 'kick',
  'Jackpot': 'coins',
  'Griffe': 'slash', 'Combo-Griffe': 'slash', 'Tranche': 'slash',
  'Force Poigne': 'clamp', 'Pince-Masse': 'clamp',
  'Tornade': 'gust',
  'Cru-Ailes': 'wing',
  'Souplesse': 'vine', 'Fouet Lianes': 'vine', 'Ligotage': 'vine',
  'Écrasement': 'slam', 'Plaquage': 'slam',
  'Coup d’Boule': 'dash', 'Charge': 'dash', 'Bélier': 'dash', 'Vive-Attaque': 'dash',
  'Koud’Korne': 'pierce', 'Furie': 'pierce', 'Picpic': 'pierce', 'Bec Vrille': 'pierce',
  'Dard-Venin': 'sting', 'Double Dard': 'sting', 'Dard-Nuée': 'sting', 'Picanon': 'sting',
  'Morsure': 'bite', 'Croc de Mort': 'bite',
  'Acide': 'sludge', 'Purédpois': 'sludge', 'Détritus': 'sludge',
  'Flammèche': 'flame', 'Lance-Flammes': 'flame', 'Danse Flammes': 'flame',
  'Pistolet à O': 'water', 'Hydrocanon': 'water', 'Cascade': 'water',
  'Laser Glace': 'ice', 'Blizzard': 'ice', 'Onde Boréale': 'ice',
  'Rafale Psy': 'psy', 'Choc Mental': 'psy', 'Psyko': 'psy',
  'Ultralaser': 'beam', 'Lance-Soleil': 'beam',
  'Vole-Vie': 'drain',
  'Tranch’Herbe': 'leaf', 'Danse Fleurs': 'leaf',
  'Draco-Rage': 'dragon',
  'Éclair': 'bolt', 'Tonnerre': 'bolt', 'Fatal-Foudre': 'bolt',
  'Jet-Pierres': 'rock',
  'Séisme': 'quake', 'Tunnel': 'quake',
  'Ombre Nocturne': 'shadow',
  'Léchouille': 'lick',
  'Massd’Os': 'bone', 'Osmerang': 'bone',
  'Météores': 'stars',
  'Pilonnage': 'eggs',
  'Écume': 'bubbles',
  'Triplattaque': 'triad',
} as const

export type Move = keyof typeof effects
export type Effect = typeof effects[Move]

// Red, Blue and Yellow. Opening move (also used to counter), finisher, series.
// 011, 014, 038 and 059 keep a move learned before evolving.
const moves: Record<number, [Move, Move?, Move?]> = {
  1: ['Fouet Lianes', 'Tranch’Herbe', 'Charge'], // bulbizarre
  2: ['Tranch’Herbe', 'Fouet Lianes'], // herbizarre
  3: ['Lance-Soleil', 'Tranch’Herbe', 'Fouet Lianes'], // florizarre
  4: ['Flammèche', 'Griffe'], // salameche
  5: ['Flammèche', 'Lance-Flammes', 'Griffe'], // reptincel
  6: ['Lance-Flammes', 'Tranche', 'Danse Flammes'], // dracaufeu
  7: ['Pistolet à O', 'Écume', 'Charge'], // carapuce
  8: ['Pistolet à O', 'Morsure', 'Écume'], // carabaffe
  9: ['Hydrocanon', 'Pistolet à O', 'Écume'], // tortank
  10: ['Charge'], // chenipan
  11: ['Charge'], // chrysacier
  12: ['Tornade', 'Choc Mental'], // papilusion
  13: ['Dard-Venin'], // aspicot
  14: ['Dard-Venin'], // coconfort
  15: ['Double Dard', 'Dard-Nuée'], // dardargnan
  16: ['Tornade', 'Vive-Attaque'], // roucool
  17: ['Tornade', 'Cru-Ailes', 'Vive-Attaque'], // roucoups
  18: ['Cru-Ailes', 'Tornade', 'Vive-Attaque'], // roucarnage
  19: ['Vive-Attaque', 'Charge'], // rattata
  20: ['Croc de Mort', 'Vive-Attaque'], // rattatac
  21: ['Picpic', 'Furie'], // piafabec
  22: ['Bec Vrille', 'Picpic', 'Furie'], // rapasdepic
  23: ['Dard-Venin', 'Morsure'], // abo
  24: ['Morsure', 'Acide', 'Dard-Venin'], // arbok
  25: ['Éclair', 'Vive-Attaque', 'Tonnerre'], // pikachu
  26: ['Tonnerre', 'Éclair'], // raichu
  27: ['Griffe', 'Dard-Venin'], // sabelette
  28: ['Tranche', 'Combo-Griffe'], // sablaireau
  29: ['Dard-Venin', 'Griffe'], // nidoran_f
  30: ['Double Pied', 'Dard-Venin', 'Combo-Griffe'], // nidorina
  31: ['Plaquage', 'Double Pied', 'Dard-Venin'], // nidoqueen
  32: ['Koud’Korne', 'Dard-Venin'], // nidoran_m
  33: ['Dard-Venin', 'Koud’Korne', 'Furie'], // nidorino
  34: ['Koud’Korne', 'Double Pied', 'Dard-Venin'], // nidoking
  35: ['Écras’Face', 'Torgnoles'], // melofee
  36: ['Torgnoles'], // melodelfe
  37: ['Flammèche', 'Danse Flammes', 'Vive-Attaque'], // goupix
  38: ['Danse Flammes', 'Flammèche', 'Vive-Attaque'], // feunard
  39: ['Torgnoles', 'Plaquage'], // rondoudou
  40: ['Torgnoles'], // grodoudou
  41: ['Morsure', 'Cru-Ailes'], // nosferapti
  42: ['Cru-Ailes', 'Morsure'], // nosferalto
  43: ['Vole-Vie', 'Acide'], // mystherbe
  44: ['Acide', 'Danse Fleurs'], // ortide
  45: ['Danse Fleurs', 'Acide'], // rafflesia
  46: ['Griffe', 'Tranche'], // paras
  47: ['Tranche', 'Griffe'], // parasect
  48: ['Choc Mental', 'Rafale Psy'], // mimitoss
  49: ['Rafale Psy', 'Psyko'], // aeromite
  50: ['Tunnel', 'Griffe'], // taupiqueur
  51: ['Séisme', 'Tunnel', 'Tranche'], // triopikeur
  52: ['Jackpot', 'Griffe', 'Combo-Griffe'], // miaouss
  53: ['Tranche', 'Jackpot', 'Morsure'], // persian
  54: ['Choc Mental', 'Griffe'], // psykokwak
  55: ['Hydrocanon', 'Choc Mental'], // akwakwak
  56: ['Poing Karaté', 'Combo-Griffe'], // ferosinge
  57: ['Balayage', 'Poing Karaté', 'Combo-Griffe'], // colossinge
  58: ['Flammèche', 'Morsure'], // caninos
  59: ['Lance-Flammes', 'Bélier'], // arcanin
  60: ['Écume', 'Pistolet à O'], // ptitard
  61: ['Pistolet à O', 'Torgnoles', 'Écume'], // tetarte
  62: ['Plaquage', 'Pistolet à O', 'Torgnoles'], // tartard
  63: ['Psyko'], // abra
  64: ['Choc Mental', 'Rafale Psy'], // kadabra
  65: ['Psyko', 'Rafale Psy', 'Choc Mental'], // alakazam
  66: ['Poing Karaté', 'Balayage'], // machoc
  67: ['Balayage', 'Poing Karaté'], // machopeur
  68: ['Poing Karaté', 'Balayage'], // mackogneur
  69: ['Fouet Lianes', 'Tranch’Herbe'], // chetiflor
  70: ['Tranch’Herbe', 'Fouet Lianes'], // boustiflor
  71: ['Tranch’Herbe', 'Acide'], // empiflor
  72: ['Acide', 'Dard-Venin'], // tentacool
  73: ['Hydrocanon', 'Acide', 'Dard-Venin'], // tentacruel
  74: ['Jet-Pierres', 'Charge'], // racaillou
  75: ['Jet-Pierres', 'Séisme'], // gravalanch
  76: ['Séisme', 'Jet-Pierres'], // grolem
  77: ['Flammèche', 'Écrasement'], // ponyta
  78: ['Danse Flammes', 'Écrasement'], // galopa
  79: ['Pistolet à O', 'Choc Mental'], // ramoloss
  80: ['Psyko', 'Pistolet à O'], // flagadoss
  81: ['Éclair', 'Météores'], // magneti
  82: ['Tonnerre', 'Éclair', 'Météores'], // magneton
  83: ['Tranche', 'Picpic'], // canarticho
  84: ['Picpic', 'Furie'], // doduo
  85: ['Bec Vrille', 'Furie'], // dodrio
  86: ['Onde Boréale', 'Coup d’Boule'], // otaria
  87: ['Laser Glace', 'Onde Boréale'], // lamantine
  88: ['Détritus', 'Écras’Face'], // tadmorv
  89: ['Détritus', 'Écras’Face'], // grotadmorv
  90: ['Onde Boréale', 'Laser Glace'], // kokiyas
  91: ['Picanon', 'Onde Boréale'], // crustabri
  92: ['Ombre Nocturne', 'Léchouille'], // fantominus
  93: ['Ombre Nocturne', 'Léchouille'], // spectrum
  94: ['Ombre Nocturne', 'Léchouille'], // ectoplasma
  95: ['Jet-Pierres', 'Charge'], // onix
  96: ['Choc Mental', 'Coup d’Boule'], // soporifik
  97: ['Psyko', 'Choc Mental'], // hypnomade
  98: ['Force Poigne', 'Écume'], // krabby
  99: ['Pince-Masse', 'Force Poigne'], // krabboss
  100: ['Météores', 'Charge'], // voltorbe
  101: ['Tonnerre', 'Météores'], // electrode
  102: ['Pilonnage', 'Lance-Soleil'], // noeunoeuf
  103: ['Pilonnage', 'Écrasement'], // noadkoko
  104: ['Massd’Os', 'Osmerang'], // osselait
  105: ['Osmerang', 'Massd’Os'], // ossatueur
  106: ['Double Pied', 'Pied Voltige'], // kicklee
  107: ['Poing Éclair', 'Poing Feu', 'Poing Comète'], // tygnon
  108: ['Écrasement', 'Souplesse'], // excelangue
  109: ['Purédpois', 'Détritus'], // smogo
  110: ['Détritus', 'Purédpois'], // smogogo
  111: ['Koud’Korne', 'Écrasement'], // rhinocorne
  112: ['Écrasement', 'Koud’Korne'], // rhinoferos
  113: ['Écras’Face', 'Torgnoles'], // leveinard
  114: ['Fouet Lianes', 'Vole-Vie'], // saquedeneu
  115: ['Poing Comète', 'Morsure'], // kangourex
  116: ['Écume', 'Pistolet à O'], // hypotrempe
  117: ['Hydrocanon', 'Pistolet à O'], // hypocean
  118: ['Koud’Korne', 'Cascade'], // poissirene
  119: ['Cascade', 'Koud’Korne'], // poissoroy
  120: ['Météores', 'Pistolet à O'], // stari
  121: ['Pistolet à O', 'Psyko'], // staross
  122: ['Choc Mental', 'Torgnoles'], // m_mime
  123: ['Tranche', 'Vive-Attaque'], // insecateur
  124: ['Poing Glace', 'Blizzard'], // lippoutou
  125: ['Poing Éclair', 'Éclair'], // elektek
  126: ['Poing Feu', 'Lance-Flammes'], // magmar
  127: ['Force Poigne', 'Tranche'], // scarabrute
  128: ['Bélier', 'Écrasement'], // tauros
  129: ['Charge'], // magicarpe
  130: ['Hydrocanon', 'Ultralaser', 'Draco-Rage'], // leviator
  131: ['Laser Glace', 'Hydrocanon'], // lokhlass
  133: ['Vive-Attaque', 'Charge', 'Morsure'], // evoli
  134: ['Pistolet à O', 'Hydrocanon', 'Onde Boréale'], // aquali
  135: ['Éclair', 'Fatal-Foudre', 'Dard-Nuée'], // voltali
  136: ['Lance-Flammes', 'Flammèche', 'Danse Flammes'], // pyroli
  137: ['Rafale Psy', 'Triplattaque'], // porygon
  138: ['Pistolet à O', 'Picanon'], // amonita
  139: ['Picanon', 'Hydrocanon'], // amonistar
  140: ['Griffe', 'Vole-Vie'], // kabuto
  141: ['Tranche', 'Hydrocanon'], // kabutops
  142: ['Cru-Ailes', 'Morsure'], // ptera
  143: ['Plaquage', 'Coup d’Boule'], // ronflex
  144: ['Blizzard', 'Laser Glace'], // artikodin
  145: ['Fatal-Foudre', 'Éclair'], // electhor
  146: ['Danse Flammes', 'Picpic'], // sulfura
  147: ['Draco-Rage', 'Ligotage'], // minidraco
  148: ['Draco-Rage', 'Souplesse'], // draco
  149: ['Ultralaser', 'Draco-Rage'], // dracolosse
  150: ['Psyko', 'Météores', 'Choc Mental'], // mewtwo
  151: ['Psyko', 'Ultimapoing'], // mew
}

export function signature(id: number) {
  return id === 132 ? 'Morphing' : moves[id][0]
}

export function attackFor(user: number, target: number, kind: Kind) {
  const copy = user === 132
  const [opening, finish, series] = moves[copy ? target : user]
  const name = kind === 'finish' ? finish ?? opening
    : kind === 'combo' || kind === 'mixed' ? series ?? opening : opening
  return { name, effect: effects[name], copy }
}

export type Attack = ReturnType<typeof attackFor>
