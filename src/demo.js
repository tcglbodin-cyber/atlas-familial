// Entirely fictional people; geographic reference names are public.
const people = [
  ['D1', 'Alex', 'MARTIN', 'M', 1985, 'Paris'],
  ['D2', 'Paul', 'MARTIN', 'M', 1955, 'Paris'], ['D3', 'Léa', 'DURAND', 'F', 1958, 'Paris'],
  ['D4', 'Pierre', 'MARTIN', 'M', 1924, 'Buzançais'], ['D5', 'Jeanne', 'BERNARD', 'F', 1930, 'Ambrugeat'],
  ['D6', 'Louis', 'DURAND', 'M', 1931, 'Jumeauville'], ['D7', 'Claire', 'PETIT', 'F', 1935, 'Paris'],
  ['D8', 'Ernest', 'MARTIN', 'M', 1895, 'Argy'], ['D9', 'Rose', 'MOREAU', 'F', 1899, 'Buzançais'],
  ['D10', 'Henri', 'BERNARD', 'M', 1900, 'Tarnac'], ['D11', 'Lucie', 'ROBERT', 'F', 1903, 'Meymac'],
  ['D12', 'André', 'DURAND', 'M', 1900, 'Soindres'], ['D13', 'Alice', 'SIMON', 'F', 1905, 'Jumeauville'],
  ['D14', 'Jules', 'PETIT', 'M', 1902, 'Paris'], ['D15', 'Louise', 'MICHEL', 'F', 1908, 'Paris'],
  ['D16', 'Étienne', 'MARTIN', 'M', 1865, 'Argy'], ['D17', 'Marie', 'LEROY', 'F', 1870, 'Buzançais'],
  ['D18', 'Antoine', 'BERNARD', 'M', 1870, 'Tarnac'], ['D19', 'Élise', 'ROUX', 'F', 1875, 'Meymac'],
  ['D20', 'Léon', 'DURAND', 'M', 1870, 'Jumeauville'], ['D21', 'Anne', 'DAVID', 'F', 1874, 'Soindres'],
  ['D22', 'Gabriel', 'PETIT', 'M', 1872, 'Paris'], ['D23', 'Madeleine', 'LAURENT', 'F', 1878, 'Paris'],
];
const families = [
  ['DF1','D2','D3','D1'], ['DF2','D4','D5','D2'], ['DF3','D6','D7','D3'],
  ['DF4','D8','D9','D4'], ['DF5','D10','D11','D5'], ['DF6','D12','D13','D6'], ['DF7','D14','D15','D7'],
  ['DF8','D16','D17','D8'], ['DF9','D18','D19','D10'], ['DF10','D20','D21','D12'], ['DF11','D22','D23','D14'],
];
export const DEMO_GEDCOM = '0 HEAD\n1 SOUR AtlasDemo\n1 CHAR UTF-8\n' + people.map(([id,first,last,sex,year,place]) => {
  const famc = families.find(f => f[3] === id);
  const fams = families.filter(f => f[1] === id || f[2] === id);
  return `0 @${id}@ INDI\n1 NAME ${first} /${last}/\n1 SEX ${sex}\n1 BIRT\n2 DATE ${year}\n2 PLAC ${place}, France\n1 NOTE Personne fictive de démonstration.\n` + (famc ? `1 FAMC @${famc[0]}@\n` : '') + fams.map(f=>`1 FAMS @${f[0]}@\n`).join('');
}).join('') + families.map(([id,husb,wife,child])=>`0 @${id}@ FAM\n1 HUSB @${husb}@\n1 WIFE @${wife}@\n1 CHIL @${child}@\n`).join('') + '0 TRLR\n';
