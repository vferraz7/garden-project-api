const { NotFoundError } = require("../../domain/errors");
const { mergeSeeds } = require("./seedRules");

/**
 * Caso de uso: atualizar um lote (eventos das sementes, encerramento, notas).
 * Sementes já enviadas ao jardim são preservadas como estão no servidor.
 */
class UpdateGermination {
  declare germinationRepository: any;
  constructor(germinationRepository) {
    this.germinationRepository = germinationRepository;
  }

  /**
   * @param {{ id: string, update: object, actorId: string }} input
   */
  async execute(input) {
    const current = await this.germinationRepository.findById(input.id, input.actorId);
    if (!current) throw new NotFoundError("Germinação não encontrada");

    const {
      ownerId: _o, id: _id, kind: _k, _id: _mongoId, __v, createdAt: _c, updatedAt: _u,
      ...fields
    } = input.update || {};
    const next = { ...fields };
    if (Array.isArray(fields.seeds)) next.seeds = mergeSeeds(current.seeds || [], fields.seeds);

    const updated = await this.germinationRepository.update(input.id, next, input.actorId);
    if (!updated) throw new NotFoundError("Germinação não encontrada");
    return updated;
  }
}

module.exports = UpdateGermination;
