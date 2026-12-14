import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";

import { startMongoMemory, stopMongoMemory } from "../../helpers/mongoMemory";

const GerminationRepositoryMongo = require("../../../dist/infrastructure/repositories/GerminationRepositoryMongo.js");
const GardenRepositoryMongo = require("../../../dist/infrastructure/repositories/GardenRepositoryMongo.js");
const { Germination, Garden } = require("../../../dist/models/index.js");

describe("integration / GerminationRepositoryMongo", () => {
  let ownerId: string;
  const repo = new GerminationRepositoryMongo();
  const gardens = new GardenRepositoryMongo();

  const batch = (id: string, extra = {}) => ({
    ownerId,
    id,
    strain: "Cannatonic",
    method: "soak_paper",
    startedAt: new Date(),
    seeds: [
      { id: `${id}-s1`, label: "CAN-1", status: "soaking" },
      { id: `${id}-s2`, label: "CAN-2", status: "soaking" },
    ],
    ...extra,
  });

  beforeAll(async () => {
    await startMongoMemory();
    ownerId = new mongoose.Types.ObjectId().toString();
  });

  afterAll(async () => {
    await stopMongoMemory();
  });

  beforeEach(async () => {
    await Germination.deleteMany({});
    await Garden.deleteMany({});
  });

  it("create é idempotente por id e escopado por dono", async () => {
    await repo.create(batch("germ1"));
    const again = await repo.create(batch("germ1", { strain: "Outra" }));
    expect(again.strain).toBe("Cannatonic");
    expect(await Germination.countDocuments({})).toBe(1);
    expect(await repo.findById("germ1", new mongoose.Types.ObjectId().toString())).toBeNull();
  });

  it("recusa lote sem sementes", async () => {
    await expect(repo.create(batch("germ-vazio", { seeds: [] }))).rejects.toThrow();
  });

  it("filtra ativos x encerrados", async () => {
    await repo.create(batch("ativo"));
    await repo.create(batch("encerrado", { closedAt: new Date() }));
    const ativos = await repo.findAll({ status: "active" }, ownerId);
    const encerrados = await repo.findAll({ status: "closed" }, ownerId);
    expect(ativos.map((g: { id: string }) => g.id)).toEqual(["ativo"]);
    expect(encerrados.map((g: { id: string }) => g.id)).toEqual(["encerrado"]);
  });

  it("markSeedPromoted grava status e vínculos só da semente certa", async () => {
    await repo.create(batch("germ2"));
    const promotedAt = new Date();
    const doc = await repo.markSeedPromoted("germ2", "germ2-s2", { plantId: "p1", gardenId: "g1", promotedAt }, ownerId);
    const [s1, s2] = doc.seeds;
    expect(s1.status).toBe("soaking");
    expect(s2.status).toBe("in_garden");
    expect(s2.plantId).toBe("p1");
    expect(s2.gardenId).toBe("g1");
  });

  it("addPlant do jardim é idempotente por plant.id e guarda a origem", async () => {
    await gardens.create({
      ownerId, id: "g1", name: "Berçário", phase: "nursery", environment: "indoor",
      day: 1, plantsCount: 0, startDate: new Date(),
    });
    const plant = {
      id: "p1", name: "Cannatonic 01", origin: "seed", seedSex: "feminized", flowering: "photo",
      source: { kind: "germination", batchId: "germ2", seedId: "germ2-s2" },
    };
    await gardens.addPlant("g1", plant, ownerId);
    await gardens.addPlant("g1", plant, ownerId);
    const garden = await gardens.findById("g1", ownerId);
    expect(garden.plants).toHaveLength(1);
    expect(garden.plantsCount).toBe(1);
    expect(garden.plants[0].source).toEqual({ kind: "germination", batchId: "germ2", seedId: "germ2-s2" });
    expect(garden.plants[0].seedSex).toBe("feminized");
  });
});
