const { NotFoundError, ValidationError, DomainError } = require("../../domain/errors");

/**
 * Caso de uso: enviar uma semente emergida para um jardim como planta.
 *
 * Ordem segura para retry sem transação: confere dono do lote e do jardim,
 * adiciona a planta (idempotente por plant.id) e só então marca a semente.
 * Um replay depois de sucesso devolve o resultado existente.
 */
class PromoteGerminationSeed {
  declare germinationRepository: any;
  declare gardenRepository: any;
  constructor(germinationRepository, gardenRepository) {
    this.germinationRepository = germinationRepository;
    this.gardenRepository = gardenRepository;
  }

  /**
   * @param {{ id: string, seedId: string, gardenId: string, plant: object, actorId: string }} input
   */
  async execute(input) {
    const { id, seedId, gardenId, plant, actorId } = input;
    const batch = await this.germinationRepository.findById(id, actorId);
    if (!batch) throw new NotFoundError("Germinação não encontrada");

    const seed = (batch.seeds || []).find((s) => s.id === seedId);
    if (!seed) throw new NotFoundError("Semente não encontrada");

    if (seed.status === "in_garden" && seed.plantId) {
      return { germination: batch, plantId: seed.plantId, gardenId: seed.gardenId };
    }
    if (seed.status === "failed") {
      throw new DomainError("Semente marcada como não vingou não pode ir para o jardim");
    }
    if (!gardenId) throw new ValidationError("Escolha o jardim de destino");
    if (!plant || typeof plant !== "object" || !plant.id || !plant.name) {
      throw new ValidationError("A planta precisa de id e nome");
    }

    const garden = await this.gardenRepository.findById(gardenId, actorId);
    if (!garden) throw new NotFoundError("Jardim não encontrado");

    const { source: _ignored, origin: _origin, ...plantFields } = plant;
    const added = await this.gardenRepository.addPlant(
      gardenId,
      {
        ...plantFields,
        strain: plantFields.strain || batch.strain,
        seedBank: plantFields.seedBank ?? batch.seedBank ?? "",
        seedSex: plantFields.seedSex ?? batch.seedSex ?? "",
        flowering: plantFields.flowering ?? batch.flowering ?? "",
        origin: "seed",
        source: { kind: "germination", batchId: id, seedId },
      },
      actorId
    );
    if (!added) throw new NotFoundError("Jardim não encontrado");

    const updated = await this.germinationRepository.markSeedPromoted(
      id,
      seedId,
      { plantId: added.id, gardenId, promotedAt: new Date() },
      actorId
    );
    return { germination: updated, plant: added, plantId: added.id, gardenId };
  }
}

module.exports = PromoteGerminationSeed;
