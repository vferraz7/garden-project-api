const { ValidationError } = require("../../domain/errors");

// Campos de semente que só o servidor grava (definidos no envio ao jardim).
const SERVER_OWNED_SEED_FIELDS = ["plantId", "gardenId", "promotedAt"];

const isPromoted = (seed) => !!seed && (seed.status === "in_garden" || !!seed.promotedAt);

/**
 * Remove o que o cliente não pode gravar numa semente. "in_garden" só existe
 * via promote: vindo do cliente, volta para "emerged".
 */
function sanitizeClientSeed(seed) {
  if (!seed || typeof seed !== "object") throw new ValidationError("Semente inválida");
  const clean = { ...seed };
  SERVER_OWNED_SEED_FIELDS.forEach((field) => delete clean[field]);
  if (clean.status === "in_garden") clean.status = "emerged";
  return clean;
}

/**
 * Junta as sementes enviadas pelo cliente com as do servidor: sementes já
 * enviadas ao jardim são imutáveis (o vínculo com a planta não se perde),
 * mesmo que o cliente mande uma versão antiga ou omita a semente.
 */
function mergeSeeds(currentSeeds = [], incomingSeeds = []) {
  const promoted = new Map(
    currentSeeds.filter(isPromoted).map((seed) => [seed.id, seed])
  );
  const merged = incomingSeeds.map((seed) =>
    promoted.has(seed?.id) ? promoted.get(seed.id) : sanitizeClientSeed(seed)
  );
  const mergedIds = new Set(merged.map((seed) => seed.id));
  promoted.forEach((seed, id) => {
    if (!mergedIds.has(id)) merged.push(seed);
  });
  return merged;
}

module.exports = { sanitizeClientSeed, mergeSeeds, isPromoted };
