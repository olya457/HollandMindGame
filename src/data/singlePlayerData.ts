export type Difficulty = 'easy' | 'medium' | 'hard';

export type CategoryId =
  | 'history'
  | 'geography'
  | 'cities'
  | 'culture'
  | 'art'
  | 'language'
  | 'royal'
  | 'funfacts';

export type Question = {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  prompt: string;
  answer: string; 
};

export type Category = {
  id: CategoryId;
  title: string;
  cardColor: string;
  icon: any;
};

export const CATEGORY_QUESTION_CARD = {
  title: 'Tap “Start” to run\ncategory randomizer.',
  icon: require('../assets/sp_question.png'),
  cardColor: '#FFE600',
};

export const CATEGORIES: Category[] = [
  { id: 'history', title: 'Dutch\nHistory', cardColor: '#F08A19', icon: require('../assets/sp_history.png') },
  { id: 'geography', title: 'Geography\nof NL', cardColor: '#2C8CFF', icon: require('../assets/sp_geography.png') },
  { id: 'cities', title: 'Cities &\nPlaces', cardColor: '#1F3D7A', icon: require('../assets/sp_cities.png') },
  { id: 'culture', title: 'Dutch\nCulture', cardColor: '#6CB240', icon: require('../assets/sp_culture.png') },
  { id: 'art', title: 'Art &\nMuseums', cardColor: '#E34C3A', icon: require('../assets/sp_art.png') },
  { id: 'language', title: 'Language\n& Words', cardColor: '#2E6DFF', icon: require('../assets/sp_language.png') },
  { id: 'royal', title: 'Royal\nNetherlands', cardColor: '#2B2D8C', icon: require('../assets/sp_royal.png') },
  { id: 'funfacts', title: 'Fun Facts\nNL', cardColor: '#F0B400', icon: require('../assets/sp_funfacts.png') },
];

const Q = (category: CategoryId, difficulty: Difficulty, prompt: string, answer: string): Question => ({
  id: `${category}_${difficulty}_${prompt}`.replace(/\s+/g, '_').toLowerCase(),
  category,
  difficulty,
  prompt,
  answer: answer.toUpperCase().trim(),
});

export const QUESTIONS: Question[] = [
  Q('history', 'easy', 'Who led the Dutch revolt against Spain?', 'ORANGE'),
  Q('history', 'easy', 'What color is strongly linked to Dutch royalty?', 'ORANGE'),
  Q('history', 'easy', 'Which empire once ruled the Netherlands?', 'SPAIN'),
  Q('history', 'easy', 'The Netherlands became a republic in which century (word form)?', 'SEVEN'),
  Q('history', 'easy', 'What family still represents the monarchy today?', 'ORANGE'),
  Q('history', 'medium', 'What treaty ended the Eighty Years’ War?', 'MUNST'),
  Q('history', 'medium', 'Which war lasted from 1568 to 1648?', 'EIGHTY'),
  Q('history', 'medium', 'Who was assassinated in 1584, a key Dutch leader?', 'WILLI'),
  Q('history', 'hard', 'What was the Dutch Republic officially called?', 'UNITED'),
  Q('history', 'hard', 'Who founded the House of Orange-Nassau (first name)?', 'WILLI'),

  Q('geography', 'easy', 'What sea borders the Netherlands to the north?', 'NORTH'),
  Q('geography', 'easy', 'What is the capital city of the Netherlands?', 'AMSTER'),
  Q('geography', 'easy', 'The country is famous for low-lying land called?', 'POLDER'),
  Q('geography', 'medium', 'What major river flows through Rotterdam?', 'MAAS'),
  Q('geography', 'medium', 'Which Dutch city hosts the international court?', 'HAGUE'),
  Q('geography', 'hard', 'What engineering project closed off the Zuiderzee?', 'AFSLUI'),
  Q('geography', 'hard', 'What reclaimed land region lies east of Amsterdam?', 'FLEVO'),

  Q('cities', 'easy', 'Which city is known for canals and bikes?', 'AMSTER'),
  Q('cities', 'easy', 'Which city hosts the Dutch government?', 'HAGUE'),
  Q('cities', 'medium', 'Which city is known for the Peace Palace?', 'HAGUE'),
  Q('cities', 'medium', 'Which city has the Erasmus Bridge?', 'ROTTA'),
  Q('cities', 'hard', 'Which city is the oldest in the Netherlands?', 'NIJME'),
  Q('cities', 'hard', 'Which city is known for its cheese market?', 'ALKMA'),

  Q('culture', 'easy', 'What wooden footwear is traditionally Dutch?', 'CLOGS'),
  Q('culture', 'easy', 'What flower is strongly linked to the Netherlands?', 'TULIP'),
  Q('culture', 'medium', 'What Dutch snack is a deep-fried meat roll?', 'KROKE'),
  Q('culture', 'medium', 'What holiday celebrates the king’s birthday?', 'KINGS'),
  Q('culture', 'hard', 'What Dutch word describes gezellig social warmth?', 'GEZEL'),
  Q('culture', 'hard', 'What snack is raw herring eaten with?', 'ONION'),

  Q('art', 'easy', 'Which Dutch painter is world-famous for sunflowers?', 'VANGOG'),
  Q('art', 'easy', 'Which artist painted “The Night Watch”?', 'REMBR'),
  Q('art', 'medium', 'Which museum displays “The Night Watch”?', 'RIJKS'),
  Q('art', 'hard', 'Which Dutch artist is linked to De Stijl?', 'MONDR'),
  Q('art', 'hard', 'What art movement uses primary colors and grids?', 'DESTI'),

  Q('language', 'easy', 'What language is spoken in the Netherlands?', 'DUTCH'),
  Q('language', 'easy', 'How do you say “hello” in Dutch?', 'HALLO'),
  Q('language', 'medium', 'What Dutch word means “bicycle”?', 'FIETS'),
  Q('language', 'hard', 'What Dutch word means “cheese” (plural form)?', 'KAZEN'),

  Q('royal', 'easy', 'What title does the Dutch head of state have?', 'KING'),
  Q('royal', 'medium', 'What royal residence is in The Hague?', 'NOORD'),
  Q('royal', 'hard', 'What year did the current king take the throne (word)?', 'THIRT'),

  Q('funfacts', 'easy', 'What structure protects land from water?', 'DIKES'),
  Q('funfacts', 'medium', 'What sport is widely played on frozen canals?', 'SKATE'),
  Q('funfacts', 'hard', 'What Dutch landscape feature is reclaimed land?', 'POLDER'),
];


export function pickQuestion(
  category: CategoryId,
  difficulty: Difficulty,
  usedIds: Set<string>
): Question | null {
  const pool = QUESTIONS.filter(
    (q) => q.category === category && q.difficulty === difficulty && !usedIds.has(q.id)
  );
  
  if (pool.length === 0) return null;
  
  return pool[Math.floor(Math.random() * pool.length)];
}