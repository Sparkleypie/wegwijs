// Finds things by the words someone would use in a question, so small words do not count.
const SMALL = new Set(('aan als bij dan dat de deze die dit doe doen door een en er gaat hebben heb het hier hoe ik in is je kan kun kunnen maak ' +
  'mag maar me met mijn moet moeten naar niet nog nu of om onze ook op over te tot u uit van voor waar wanneer waarom wat we wel welke wie wij wil word wordt ' +
  'zich zijn zo').split(' '));

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export const wordsOf = (query) => [...new Set(plain(query).split(/[^a-z0-9]+/).filter((word) => word.length > 1 && !SMALL.has(word)))];

// "declaraties" should also find "declaratie", and the other way around.
const stem = (word) => (word.length > 5 ? word.replace(/(en|s|n|e)$/, '') : word);

function score(words, fields) {
  let total = 0;
  for (const word of words) {
    let best = 0;
    for (const [text, weight] of fields) if (plain(text ?? '').includes(stem(word))) best = Math.max(best, weight);
    total += best;
  }
  return total;
}

export function search(data, query) {
  const words = wordsOf(query);
  const nameOf = (id) => data.people.find((person) => person.id === id)?.name;
  const rank = (items, fields) => items.map((item) => ({ item, points: words.length ? score(words, fields(item)) : 0 }))
    .filter(({ points }) => points > 0).sort((a, b) => b.points - a.points).map(({ item }) => item);
  return {
    pages: rank(data.pages, (page) => [[page.title, 5], [page.category, 2], [page.body, 1]]),
    topics: rank(data.topics, (topic) => [[topic.name, 5], [topic.note, 2], [nameOf(topic.personId), 4]]),
    questions: rank(data.questions, (question) => [[question.text, 4], [question.answer, 2]])
  };
}

// Pages that may already hold the answer to a question that is being typed. Only the title counts, or everything matches.
export const suggest = (data, query) => search({ ...data, topics: [], questions: [], pages: data.pages.map((page) => ({ ...page, body: '' })) }, query).pages.slice(0, 3);
