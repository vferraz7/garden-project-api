const { capPaginationLimit } = require("../../config/pagination");

/**
 * Caso de uso: listar lotes de germinação do usuário (mais recentes primeiro).
 */
class ListGerminations {
  declare germinationRepository: any;
  constructor(germinationRepository) {
    this.germinationRepository = germinationRepository;
  }

  /**
   * @param {{ status?: string, limit?: number, skip?: number, actorId: string }} input
   */
  async execute(input: Record<string, unknown>) {
    const limitRaw = input.limit != null ? parseInt(String(input.limit), 10) : undefined;
    const skip = input.skip != null ? parseInt(String(input.skip), 10) : undefined;
    const status = input.status === "active" || input.status === "closed" ? input.status : undefined;
    const filter = {
      status,
      limit: capPaginationLimit(limitRaw),
      skip: Number.isInteger(skip) && skip >= 0 ? skip : undefined,
    };
    return this.germinationRepository.findAll(filter, input.actorId);
  }
}

module.exports = ListGerminations;
