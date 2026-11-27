// Generate plausible case forms of a Russian name/phrase.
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

function adjectiveDative(word, out) {
  if (word.endsWith("яя")) out.add(word.slice(0, -2) + "ей");
  if (word.endsWith("ая")) out.add(word.slice(0, -2) + "ой");
  if (word.endsWith("ое")) out.add(word.slice(0, -2) + "ому");
  if (word.endsWith("ее")) out.add(word.slice(0, -2) + "ему");
  if (word.endsWith("ый")) out.add(word.slice(0, -2) + "ому");
  if (word.endsWith("ой")) out.add(word.slice(0, -2) + "ому");
  if (word.endsWith("ий")) out.add(word.slice(0, -2) + "ему");
}

function adjectiveGenitive(word, out) {
  if (word.endsWith("яя")) out.add(word.slice(0, -2) + "ей");
  if (word.endsWith("ая")) out.add(word.slice(0, -2) + "ой");
  if (word.endsWith("ое")) out.add(word.slice(0, -2) + "ого");
  if (word.endsWith("ее")) out.add(word.slice(0, -2) + "его");
  if (word.endsWith("ый")) out.add(word.slice(0, -2) + "ого");
  if (word.endsWith("ой")) out.add(word.slice(0, -2) + "ого");
  if (word.endsWith("ий")) out.add(word.slice(0, -2) + "его");
}

function adjectiveAccusative(word, out) {
  if (word.endsWith("яя")) out.add(word.slice(0, -2) + "юю");
  if (word.endsWith("ая")) out.add(word.slice(0, -2) + "ую");
  if (word.endsWith("ое")) out.add(word);
  if (word.endsWith("ее")) out.add(word);
  if (word.endsWith("ый")) {
    out.add(word);
    out.add(word.slice(0, -2) + "ого");
  }
  if (word.endsWith("ой")) {
    out.add(word);
    out.add(word.slice(0, -2) + "ого");
  }
  if (word.endsWith("ий")) {
    out.add(word);
    out.add(word.slice(0, -2) + "его");
  }
}

function dativeCandidates(word) {
  const out = new Set();
  if (!word) return [];

  if (word.endsWith("ы") || word.endsWith("и")) {
    out.add(word.slice(0, -1) + "ам");
    out.add(word.slice(0, -1) + "ям");
    return [...out];
  }

  adjectiveDative(word, out);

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

  if (word.endsWith("ы") || word.endsWith("и")) {
    if (word.endsWith("очки")) {
      out.add(word.slice(0, -2) + "ек");
    }
    if (word.endsWith("ечки")) {
      out.add(word.slice(0, -2) + "ек");
    }
    const stem = word.slice(0, -1);
    out.add(stem + "ов");
    out.add(stem + "ей");
    out.add(stem + "ев");
    out.add(stem + "ек");
    return [...out];
  }

  adjectiveGenitive(word, out);

  if (word.endsWith("ия")) {
    out.add(word.slice(0, -2) + "ии");
  } else if (word.endsWith("ья")) {
    out.add(word.slice(0, -2) + "ьи");
  } else if (word.endsWith("я")) {
    out.add(word.slice(0, -1) + "и");
  } else if (word.endsWith("а")) {
    const stem = word.slice(0, -1);
    const lastStem = stem.slice(-1);
    if (["к", "г", "х", "ж", "ш", "щ", "ч", "ц"].includes(lastStem)) {
      out.add(stem + "и");
    } else {
      out.add(stem + "ы");
    }
    out.add(stem + "и");
    out.add(stem + "ы");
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

  if (word.endsWith("ы") || word.endsWith("и")) {
    out.add(word);
    return [...out];
  }

  adjectiveAccusative(word, out);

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
