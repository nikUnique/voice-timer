// Generate plausible case forms of a Russian name/phrase.
//
// Russian voice commands use different grammatical cases for timer and contact
// names ("пауза Фокуса", "начни Фокус", "позвони Владимиру"), so the
// recognizer grammar and the matchers need to know those forms. Full
// morphological declension is out of scope; these heuristic candidates cover
// the common name endings and are used both to extend the Vosk grammar and to
// match a recognized utterance back to a timer/contact. Returns lowercased
// candidate strings (non-nominative forms only; callers add the original
// nominative form themselves). Non-Cyrillic input yields [].
export function toDativeVariants(name) {
  const value = String(name ?? "").trim();
  if (!value) return [];
  if (!/\p{Script=Cyrillic}/u.test(value)) return [];

  const words = value.split(/\s+/).filter(Boolean);
  const perWord = words.map((word) => dativeCandidates(word.toLowerCase()));
  return cartesian(perWord)
    .map((combo) => combo.join(" "))
    .filter(Boolean);
}

export function toGenitiveVariants(name) {
  const value = String(name ?? "").trim();
  if (!value) return [];
  if (!/\p{Script=Cyrillic}/u.test(value)) return [];

  const words = value.split(/\s+/).filter(Boolean);
  const perWord = words.map((word) => genitiveCandidates(word.toLowerCase()));
  return cartesian(perWord)
    .map((combo) => combo.join(" "))
    .filter(Boolean);
}

export function toAccusativeVariants(name) {
  const value = String(name ?? "").trim();
  if (!value) return [];
  if (!/\p{Script=Cyrillic}/u.test(value)) return [];

  const words = value.split(/\s+/).filter(Boolean);
  const perWord = words.map((word) => accusativeCandidates(word.toLowerCase()));
  return cartesian(perWord)
    .map((combo) => combo.join(" "))
    .filter(Boolean);
}

function dativeCandidates(word) {
  const out = new Set();
  if (!word) return [];

  if (word.endsWith("ия")) {
    out.add(word.slice(0, -2) + "ии");
  } else if (word.endsWith("ья")) {
    out.add(word.slice(0, -2) + "ье");
    out.add(word.slice(0, -2) + "ьи");
  } else if (word.endsWith("я")) {
    out.add(word.slice(0, -1) + "е");
    out.add(word.slice(0, -1) + "и");
  } else if (word.endsWith("а")) {
    out.add(word.slice(0, -1) + "е");
    out.add(word.slice(0, -1) + "ой");
    out.add(word.slice(0, -1) + "ей");
  } else if (word.endsWith("о")) {
    out.add(word + "у");
  } else if (word.endsWith("е")) {
    out.add(word.slice(0, -1) + "ю");
    out.add(word.slice(0, -1) + "е");
  } else if (word.endsWith("ь")) {
    out.add(word.slice(0, -1) + "и");
    out.add(word.slice(0, -1) + "ю");
  } else if (word.endsWith("й")) {
    out.add(word.slice(0, -1) + "ю");
  } else {
    out.add(word + "у");
    out.add(word + "ю");
  }

  return [...out];
}

function genitiveCandidates(word) {
  const out = new Set();
  if (!word) return [];

  if (word.endsWith("ия")) {
    out.add(word.slice(0, -2) + "ии");
  } else if (word.endsWith("ья")) {
    out.add(word.slice(0, -2) + "ьи");
  } else if (word.endsWith("я")) {
    out.add(word.slice(0, -1) + "и");
  } else if (word.endsWith("а")) {
    out.add(word.slice(0, -1) + "ы");
    out.add(word.slice(0, -1) + "и");
  } else if (word.endsWith("о")) {
    out.add(word.slice(0, -1) + "а");
  } else if (word.endsWith("е")) {
    out.add(word.slice(0, -1) + "я");
  } else if (word.endsWith("ь")) {
    out.add(word.slice(0, -1) + "и");
    out.add(word.slice(0, -1) + "я");
  } else if (word.endsWith("й")) {
    out.add(word.slice(0, -1) + "я");
  } else {
    out.add(word + "а");
  }

  return [...out];
}

function accusativeCandidates(word) {
  const out = new Set();
  if (!word) return [];

  if (word.endsWith("ия")) {
    out.add(word.slice(0, -2) + "ию");
  } else if (word.endsWith("ья")) {
    out.add(word.slice(0, -2) + "ью");
  } else if (word.endsWith("я")) {
    out.add(word.slice(0, -1) + "ю");
  } else if (word.endsWith("а")) {
    out.add(word.slice(0, -1) + "у");
  } else if (word.endsWith("о")) {
    out.add(word);
  } else if (word.endsWith("е")) {
    out.add(word);
    out.add(word.slice(0, -1) + "ю");
  } else if (word.endsWith("ь")) {
    out.add(word);
    out.add(word.slice(0, -1) + "я");
  } else if (word.endsWith("й")) {
    out.add(word);
    out.add(word.slice(0, -1) + "я");
  } else {
    out.add(word);
    out.add(word + "а");
  }

  return [...out];
}

function cartesian(arrays) {
  return arrays.reduce((acc, cur) => {
    if (!acc.length) return cur.map((x) => [x]);
    const res = [];
    for (const a of acc) for (const c of cur) res.push([...a, c]);
    return res;
  }, []);
}
