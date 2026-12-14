const GerminationRepository = require("../../application/ports/germinationRepository");
const { Germination } = require("../../models");
const { toOwnerObjectId } = require("../mongoId");

const isDuplicateKey = (err) => !!err && typeof err === "object" && (err as { code?: number }).code === 11000;

/**
 * Implementação concreta de GerminationRepository usando Mongoose.
 */
class GerminationRepositoryMongo extends GerminationRepository {
  async findAll(filter: Record<string, unknown> = {}, ownerId: string) {
    const oid = toOwnerObjectId(ownerId);
    const { status, limit, skip } = filter as { status?: string; limit?: number; skip?: number };
    const queryFilter: Record<string, unknown> = { ownerId: oid };
    if (status === "active") queryFilter.closedAt = null;
    if (status === "closed") queryFilter.closedAt = { $ne: null };

    let query = Germination.find(queryFilter).sort({ startedAt: -1 });
    if (Number.isInteger(limit) && limit > 0) query = query.limit(limit);
    if (Number.isInteger(skip) && skip >= 0) query = query.skip(skip);
    return query.lean();
  }

  async findById(id, ownerId) {
    const oid = toOwnerObjectId(ownerId);
    const doc = await Germination.findOne({ id, ownerId: oid }).lean();
    return doc || null;
  }

  // Idempotente: o outbox do app pode reenviar o mesmo create após um
  // timeout. Se o lote já existe, devolve o existente em vez de erro 500.
  async create(germination) {
    const oid = toOwnerObjectId(String(germination.ownerId));
    const existing = await Germination.findOne({ id: germination.id, ownerId: oid }).lean();
    if (existing) return existing;
    try {
      const doc = await Germination.create({ ...germination, ownerId: oid });
      return doc.toObject ? doc.toObject() : doc;
    } catch (err) {
      if (isDuplicateKey(err)) {
        return Germination.findOne({ id: germination.id, ownerId: oid }).lean();
      }
      throw err;
    }
  }

  async update(id, update, ownerId) {
    const oid = toOwnerObjectId(ownerId);
    const doc = await Germination.findOneAndUpdate(
      { id, ownerId: oid },
      { $set: { ...update, lastUpdated: new Date() } },
      { returnDocument: "after", runValidators: true }
    ).lean();
    return doc || null;
  }

  async delete(id, ownerId) {
    const oid = toOwnerObjectId(ownerId);
    const doc = await Germination.findOneAndDelete({ id, ownerId: oid });
    return !!doc;
  }

  async markSeedPromoted(id, seedId, promotion, ownerId) {
    const oid = toOwnerObjectId(ownerId);
    const doc = await Germination.findOneAndUpdate(
      { id, ownerId: oid, "seeds.id": seedId },
      {
        $set: {
          "seeds.$.status": "in_garden",
          "seeds.$.plantId": promotion.plantId,
          "seeds.$.gardenId": promotion.gardenId,
          "seeds.$.promotedAt": promotion.promotedAt,
          lastUpdated: new Date(),
        },
      },
      { returnDocument: "after" }
    ).lean();
    return doc || null;
  }
}

module.exports = GerminationRepositoryMongo;
