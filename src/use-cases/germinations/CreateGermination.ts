const { ValidationError } = require("../../domain/errors");
const { sanitizeClientSeed } = require("./seedRules");

/**
 * Caso de uso: iniciar um lote de germinação. Idempotente por id (o app
 * gera o id; um replay do outbox devolve o lote existente).
 */
class CreateGermination {
  declare germinationRepository: any;
  constructor(germinationRepository) {
    this.germinationRepository = germinationRepository;
  }

  /**
   * @param {object} input - campos do lote + actorId
   */
  async execute(input) {
    const { actorId, ownerId: _o, _id, __v, createdAt: _c, updatedAt: _u, ...fields } = input;
    if (!fields.id) throw new ValidationError("id do lote é obrigatório");
    const seeds = Array.isArray(fields.seeds) ? fields.seeds.map(sanitizeClientSeed) : [];
    return this.germinationRepository.create({
      ...fields,
      seeds,
      closedAt: fields.closedAt ?? null,
      ownerId: actorId,
    });
  }
}

module.exports = CreateGermination;
