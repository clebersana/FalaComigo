export interface GameItem {
  instructionColor?: string;
  nameSyllables: string[];
  colorSyllables?: string[];
  gender?: 'm' | 'f' | 'mp' | 'fp' | string;
}

export interface Pool {
  promptPrefix: string;
  itemKeys: string[];
  items: Record<string, GameItem>;
  colorKeys?: string[];
  colors?: any;
}

export const pools: Record<string, Pool> = {
  frutas: {
    promptPrefix: 'Toque na fruta',
    itemKeys: ['morango', 'banana', 'uva', 'maca', 'pera', 'laranja', 'limao', 'abacaxi'],
    items: {
      morango: { instructionColor: 'vermelha', nameSyllables: ['Mo', 'ran', 'go'], colorSyllables: ['Ver', 'me', 'lho'] },
      banana: { instructionColor: 'amarela', nameSyllables: ['Ba', 'na', 'na'], colorSyllables: ['A', 'ma', 're', 'la'] },
      uva: { instructionColor: 'roxa', nameSyllables: ['U', 'va'], colorSyllables: ['Ro', 'xa'] },
      maca: { instructionColor: 'vermelha', nameSyllables: ['Ma', 'çã'], colorSyllables: ['Ver', 'me', 'lha'] },
      pera: { instructionColor: 'verde', nameSyllables: ['Pe', 'ra'], colorSyllables: ['Ver', 'de'] },
      laranja: { instructionColor: 'laranja', nameSyllables: ['La', 'ran', 'ja'], colorSyllables: ['La', 'ran', 'ja'] },
      limao: { instructionColor: 'verde', nameSyllables: ['Li', 'mão'], colorSyllables: ['Ver', 'de'] },
      abacaxi: { instructionColor: 'amarela', nameSyllables: ['A', 'ba', 'ca', 'xi'], colorSyllables: ['A', 'ma', 're', 'lo'] }
    }
  },
  vegetais: {
    promptPrefix: 'Toque no vegetal',
    itemKeys: ['cenoura', 'tomate', 'alface', 'pepino', 'berinjela', 'abobora', 'cebola', 'brocolis'],
    items: {
      cenoura: { instructionColor: 'laranja', nameSyllables: ['Ce', 'nou', 'ra'], colorSyllables: ['La', 'ran', 'ja'] },
      tomate: { instructionColor: 'vermelho', nameSyllables: ['To', 'ma', 'te'], colorSyllables: ['Ver', 'me', 'lho'] },
      alface: { instructionColor: 'verde', nameSyllables: ['Al', 'fa', 'ce'], colorSyllables: ['Ver', 'de'] },
      pepino: { instructionColor: 'verde', nameSyllables: ['Pe', 'pi', 'no'], colorSyllables: ['Ver', 'de'] },
      berinjela: { instructionColor: 'roxo', nameSyllables: ['Be', 'rin', 'je', 'la'], colorSyllables: ['Ro', 'xa'] },
      abobora: { instructionColor: 'laranja', nameSyllables: ['A', 'bó', 'bo', 'ra'], colorSyllables: ['La', 'ran', 'ja'] },
      cebola: { instructionColor: 'branco', nameSyllables: ['Ce', 'bo', 'la'], colorSyllables: ['Bran', 'ca'] },
      brocolis: { instructionColor: 'verde', nameSyllables: ['Bró', 'co', 'lis'], colorSyllables: ['Ver', 'de'] }
    }
  },
  formas: {
    promptPrefix: 'Mova a forma',
    itemKeys: ['circulo','triangulo','quadrado','retangulo','coracao','estrela','nuvem','oval','rosto','hexagono','losango','cruz','lua','gota','flor','seta'],
    colorKeys: ['vermelho','azul','verde','amarelo','roxo','laranja'],
    items: {
      circulo:   { nameSyllables:['Cír','cu','lo'], gender:'m' },
      triangulo: { nameSyllables:['Tri','ân','gu','lo'], gender:'m' },
      quadrado:  { nameSyllables:['Qua','dra','do'], gender:'m' },
      retangulo: { nameSyllables:['Re','tân','gu','lo'], gender:'m' },
      coracao:   { nameSyllables:['Co','ra','ção'], gender:'m' },
      estrela:   { nameSyllables:['Es','tre','la'], gender:'f' },
      nuvem:     { nameSyllables:['Nu','vem'], gender:'f' },
      oval:      { nameSyllables:['O','val'], gender:'m' },
      rosto:     { nameSyllables:['Ros','to'], gender:'m' },
      hexagono:  { nameSyllables:['He','xá','go','no'], gender:'m' },
      losango:   { nameSyllables:['Lo','san','go'], gender:'m' },
      cruz:      { nameSyllables:['Cruz'], gender:'f' },
      lua:       { nameSyllables:['Lu','a'], gender:'f' },
      gota:      { nameSyllables:['Go','ta'], gender:'f' },
      flor:      { nameSyllables:['Flor'], gender:'f' },
      seta:      { nameSyllables:['Se','ta'], gender:'f' }
    },
    colors: {
      vermelho: { m:'vermelho', f:'vermelha', syM:['Ver','me','lho'], syF:['Ver','me','lha'], hex:'#D6453D' },
      azul:     { m:'azul', f:'azul', syM:['A','zul'], syF:['A','zul'], hex:'#4F8FC4' },
      verde:    { m:'verde', f:'verde', syM:['Ver','de'], syF:['Ver','de'], hex:'#7FAE6E' },
      amarelo:  { m:'amarelo', f:'amarela', syM:['A','ma','re','lo'], syF:['A','ma','re','la'], hex:'#E8C24C' },
      roxo:     { m:'roxo', f:'roxa', syM:['Ro','xo'], syF:['Ro','xa'], hex:'#8B6BAF' },
      laranja:  { m:'laranja', f:'laranja', syM:['La','ran','ja'], syF:['La','ran','ja'], hex:'#E8923D' }
    }
  },
  roupas: {
    promptPrefix: 'Vista a',
    itemKeys: ['chapeu','camisa','colete','casaco','calca','luvas','meias','sapatos'],
    colorKeys: ['vermelho','azul','verde','amarelo','roxo','laranja'],
    items: {
      chapeu: { nameSyllables:['Cha','péu'], gender:'m' },
      camisa: { nameSyllables:['Ca','mi','sa'], gender:'f' },
      colete: { nameSyllables:['Co','le','te'], gender:'m' },
      casaco: { nameSyllables:['Ca','sa','co'], gender:'m' },
      calca:  { nameSyllables:['Cal','ça'], gender:'f' },
      luvas:  { nameSyllables:['Lu','vas'], gender:'fp' },
      meias:  { nameSyllables:['Mei','as'], gender:'fp' },
      sapatos:{ nameSyllables:['Sa','pa','tos'], gender:'mp' }
    },
    colors: {
      vermelho: { m:'vermelho', f:'vermelha', mp:'vermelhos', fp:'vermelhas', syM:['Ver','me','lho'], syF:['Ver','me','lha'], syMP:['Ver','me','lhos'], syFP:['Ver','me','lhas'], hex:'#D6453D' },
      azul:     { m:'azul', f:'azul', mp:'azuis', fp:'azuis', syM:['A','zul'], syF:['A','zul'], syMP:['A','zuis'], syFP:['A','zuis'], hex:'#4F8FC4' },
      verde:    { m:'verde', f:'verde', mp:'verdes', fp:'verdes', syM:['Ver','de'], syF:['Ver','de'], syMP:['Ver','des'], syFP:['Ver','des'], hex:'#7FAE6E' },
      amarelo:  { m:'amarelo', f:'amarela', mp:'amarelos', fp:'amarelas', syM:['A','ma','re','lo'], syF:['A','ma','re','la'], syMP:['A','ma','re','los'], syFP:['A','ma','re','las'], hex:'#E8C24C' },
      roxo:     { m:'roxo', f:'roxa', mp:'roxos', fp:'roxas', syM:['Ro','xo'], syF:['Ro','xa'], syMP:['Ro','xos'], syFP:['Ro','xas'], hex:'#8B6BAF' },
      laranja:  { m:'laranja', f:'laranja', mp:'laranjas', fp:'laranjas', syM:['La','ran','ja'], syF:['La','ran','ja'], syMP:['La','ran','jas'], syFP:['La','ran','jas'], hex:'#E8923D' }
    }
  },
  clima: {
    promptPrefix: 'Escolha',
    itemKeys: ['sol', 'lua', 'nuvem-chuva', 'guarda-chuva', 'oculos', 'pijama'],
    colors: {}, // Ignorado no clima binário
    items: {
      sol: { nameSyllables: ['Sol'], gender: 'm' },
      lua: { nameSyllables: ['Lu', 'a'], gender: 'f' },
      'nuvem-chuva': { nameSyllables: ['Nu', 'vem'], gender: 'f' },
      'guarda-chuva': { nameSyllables: ['Guar', 'da', 'chu', 'va'], gender: 'm' },
      oculos: { nameSyllables: ['Ó', 'cu', 'los'], gender: 'm' },
      pijama: { nameSyllables: ['Pi', 'ja', 'ma'], gender: 'm' }
    }
  }
};

export const positiveOpeners = [
  'Isso mesmo!',
  'Muito bem!',
  'Parabéns!',
  'Excelente!',
  'Show de bola!',
  'Mandou bem!',
  'Perfeito!',
  'Incrível!'
];
