const { NotFoundError, DomainError } = require("../../domain/errors");
const { isPromoted } = require("./seedRules");

/**
 * Caso de uso: excluir um lote. Lotes que já enviaram mudas ao jardim não
 * podem ser excluídos (a origem das plantas quebraria) — só encerrados.
 */
class DeleteGermination {
  declare germinationRepository: any;
  constructor(germinationRepository) {
    this.germinationRepository = germinationRepository;
  }

  /**
   * @param {{ id: string, actorId: string }} input
   */
  async execute(input) {
    const current = await this.germinationRepository.findById(input.id, input.actorId);
    if (!current) throw new NotFoundError("Germinação não encontrada");
    if ((current.seeds || []).some(isPromoted)) {
      throw new DomainError("Este lote já enviou mudas para um jardim. Encerre o lote em vez de excluir.");
    }
    await this.germinationRepository.delete(input.id, input.actorId);
    return true;
  }
}

module.exports = DeleteGermination;
