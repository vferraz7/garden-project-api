import { describe, it, expect, vi } from "vitest";

const PromoteGerminationSeed = require("../../../dist/use-cases/germinations/PromoteGerminationSeed.js");
const { NotFoundError, DomainError, ValidationError } = require("../../../dist/domain/errors.js");

const actorId = "507f1f77bcf86cd799439011";
const batch = (seedOverrides = {}) => ({
  id: "germ1",
  strain: "Cannatonic",
  seedBank: "Resin Seeds",
  seedSex: "feminized",
  flowering: "photo",
  seeds: [{ id: "s1", label: "CAN-1", status: "emerged", emergedAt: new Date(), ...seedOverrides }],
});

describe("use-cases/PromoteGerminationSeed", () => {
  it("cria a planta com origem e marca a semente", async () => {
    const germRepo = {
      findById: vi.fn().mockResolvedValue(batch()),
      markSeedPromoted: vi.fn().mockResolvedValue({ id: "germ1" }),
    };
    const gardenRepo = {
      findById: vi.fn().mockResolvedValue({ id: "g1" }),
      addPlant: vi.fn().mockImplementation(async (_g, plant) => plant),
    };
    const uc = new PromoteGerminationSeed(germRepo, gardenRepo);
    const res = await uc.execute({
      id: "germ1", seedId: "s1", gardenId: "g1", actorId,
      plant: { id: "p1", name: "Cannatonic 01", origin: "clone", source: { kind: "x" } },
    });
    const plant = gardenRepo.addPlant.mock.calls[0][1];
    expect(plant.origin).toBe("seed");
    expect(plant.strain).toBe("Cannatonic");
    expect(plant.seedSex).toBe("feminized");
    expect(plant.source).toEqual({ kind: "germination", batchId: "germ1", seedId: "s1" });
    expect(germRepo.markSeedPromoted).toHaveBeenCalledWith(
      "germ1", "s1", expect.objectContaining({ plantId: "p1", gardenId: "g1" }), actorId
    );
    expect(res.plantId).toBe("p1");
  });

  it("é idempotente quando a semente já foi enviada", async () => {
    const germRepo = {
      findById: vi.fn().mockResolvedValue(batch({ status: "in_garden", plantId: "p1", gardenId: "g1" })),
      markSeedPromoted: vi.fn(),
    };
    const gardenRepo = { findById: vi.fn(), addPlant: vi.fn() };
    const uc = new PromoteGerminationSeed(germRepo, gardenRepo);
    const res = await uc.execute({ id: "germ1", seedId: "s1", gardenId: "g1", actorId, plant: { id: "p1", name: "x" } });
    expect(res.plantId).toBe("p1");
    expect(gardenRepo.addPlant).not.toHaveBeenCalled();
    expect(germRepo.markSeedPromoted).not.toHaveBeenCalled();
  });

  it("recusa semente que não vingou, jardim de outro dono e planta sem nome", async () => {
    const gardenRepo = { findById: vi.fn().mockResolvedValue(null), addPlant: vi.fn() };
    const failed = new PromoteGerminationSeed({ findById: vi.fn().mockResolvedValue(batch({ status: "failed" })) }, gardenRepo);
    await expect(failed.execute({ id: "germ1", seedId: "s1", gardenId: "g1", actorId, plant: { id: "p", name: "n" } }))
      .rejects.toBeInstanceOf(DomainError);

    const ok = { findById: vi.fn().mockResolvedValue(batch()) };
    await expect(new PromoteGerminationSeed(ok, gardenRepo).execute({ id: "germ1", seedId: "s1", gardenId: "g1", actorId, plant: { id: "p", name: "n" } }))
      .rejects.toBeInstanceOf(NotFoundError);
    await expect(new PromoteGerminationSeed(ok, gardenRepo).execute({ id: "germ1", seedId: "s1", gardenId: "g1", actorId, plant: { id: "p" } }))
      .rejects.toBeInstanceOf(ValidationError);
    expect(gardenRepo.addPlant).not.toHaveBeenCalled();
  });
});
