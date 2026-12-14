// Porta (interface) para acesso a lotes de germinação na arquitetura limpa.

class GerminationRepository {
  /**
   * @param {{ status?: 'active'|'closed', limit?: number, skip?: number }} filter
   * @param {string} ownerId
   */
  async findAll(filter, ownerId) {
    throw new Error("GerminationRepository.findAll não implementado");
  }

  /**
   * @param {string} id
   * @param {string} ownerId
   */
  async findById(id, ownerId) {
    throw new Error("GerminationRepository.findById não implementado");
  }

  /**
   * Idempotente por (ownerId, id): se o lote já existe, devolve o existente.
   * @param {object} germination
   */
  async create(germination) {
    throw new Error("GerminationRepository.create não implementado");
  }

  /**
   * @param {string} id
   * @param {object} update
   * @param {string} ownerId
   */
  async update(id, update, ownerId) {
    throw new Error("GerminationRepository.update não implementado");
  }

  /**
   * @param {string} id
   * @param {string} ownerId
   * @returns {Promise<boolean>}
   */
  async delete(id, ownerId) {
    throw new Error("GerminationRepository.delete não implementado");
  }

  /**
   * Marca a semente como enviada ao jardim (status in_garden + vínculos).
   * @param {string} id
   * @param {string} seedId
   * @param {{ plantId: string, gardenId: string, promotedAt: Date }} promotion
   * @param {string} ownerId
   */
  async markSeedPromoted(id, seedId, promotion, ownerId) {
    throw new Error("GerminationRepository.markSeedPromoted não implementado");
  }
}

module.exports = GerminationRepository;
