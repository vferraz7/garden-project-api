const { NotFoundError } = require("../../domain/errors");

/**
 * Caso de uso: obter um lote de germinação pelo id.
 */
class GetGerminationById {
  declare germinationRepository: any;
  constructor(germinationRepository) {
    this.germinationRepository = germinationRepository;
  }

  /**
   * @param {{ id: string, actorId: string }} input
   */
  async execute(input) {
    const germination = await this.germinationRepository.findById(input.id, input.actorId);
    if (!germination) throw new NotFoundError("Germinação não encontrada");
    return germination;
  }
}

module.exports = GetGerminationById;
