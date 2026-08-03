/**
 * Genuine TF-IDF + cosine similarity text matching.
 *
 * This is a real, deterministic implementation of the classic information-
 * retrieval algorithm — not a stub. Given a "document" (the composite text of
 * an item) and a small corpus of candidate documents, it:
 *   1. Tokenizes and normalizes each document (lowercase, strip punctuation, drop stopwords)
 *   2. Builds a term-frequency vector per document
 *   3. Weights each term by inverse-document-frequency across the corpus
 *   4. Computes the cosine similarity between the source vector and each candidate vector
 *
 * It requires no external service, no API key, and no network call, so it
 * runs identically in local dev and in production. If you later want to swap
 * in OpenAI/HuggingFace sentence embeddings, replace `vectorize()` with an
 * embedding call and keep `cosineSimilarity()` — the rest of the pipeline is
 * embedding-agnostic.
 */

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "in", "on", "at", "to", "for", "with",
  "is", "it", "this", "that", "my", "i", "was", "were", "be", "been", "has",
  "have", "had", "near", "some", "please", "contact", "if", "found",
]);

const tokenize = (text) =>
  (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));

const termFrequency = (tokens) => {
  const tf = {};
  tokens.forEach((t) => {
    tf[t] = (tf[t] || 0) + 1;
  });
  const total = tokens.length || 1;
  Object.keys(tf).forEach((k) => (tf[k] /= total));
  return tf;
};

const buildIdf = (allTokenLists) => {
  const df = {};
  allTokenLists.forEach((tokens) => {
    new Set(tokens).forEach((t) => {
      df[t] = (df[t] || 0) + 1;
    });
  });
  const N = allTokenLists.length;
  const idf = {};
  Object.keys(df).forEach((t) => {
    idf[t] = Math.log(1 + N / df[t]);
  });
  return idf;
};

export const cosineSimilarity = (vecA, vecB) => {
  const terms = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  terms.forEach((t) => {
    const a = vecA[t] || 0;
    const b = vecB[t] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  });
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
};

/**
 * Returns the cosine similarity (0-1) between `sourceDoc` and each document
 * in `candidateDocs`, using TF-IDF weights computed over the whole corpus
 * (source + candidates) so IDF reflects the actual comparison set.
 */
export const tfidfSimilarityBatch = (sourceDoc, candidateDocs) => {
  const sourceTokens = tokenize(sourceDoc);
  const candidateTokenLists = candidateDocs.map(tokenize);
  const idf = buildIdf([sourceTokens, ...candidateTokenLists]);

  const weight = (tf) => {
    const vec = {};
    Object.entries(tf).forEach(([term, freq]) => {
      vec[term] = freq * (idf[term] || 0);
    });
    return vec;
  };

  const sourceVec = weight(termFrequency(sourceTokens));
  return candidateTokenLists.map((tokens) => cosineSimilarity(sourceVec, weight(termFrequency(tokens))));
};
