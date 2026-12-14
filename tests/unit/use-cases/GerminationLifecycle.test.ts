import { describe, it, expect, vi } from "vitest";

const CreateGermination = require("../../../dist/use-cases/germinations/CreateGermination.js");
const UpdateGermination = require("../../../dist/use-cases/germinations/UpdateGermination.js");
const DeleteGermination = require("../../../dist/use-cases/germinations/DeleteGermination.js");
const { DomainError, ValidationError } = require("../../../dist/domain/errors.js");

const actorId = "507f1f77bcf86cd799439011";

describe("use-cases/CreateGermination", () => {
  it("grava com ownerId do token e limpa campos que só o servidor define", async () => {
    const repo = { create: vi.fn().mockImplementation(async (doc) => doc) };
    const doc = await new CreateGermination(repo).execute({
      id: "germ1", strain: "X", method: "soak_paper", startedAt: new Date(), actorId, ownerId: "outro",
      seeds: [{ id: "s1", label: "X-1", status: "in_garden", plantId: "p9", promotedAt: new Date() }],
    });
    expect(doc.ownerId).toBe(actorId);
    expect(doc.seeds[0].status).toBe("emerged");
    expect(doc.seeds[0].plantId).toBeUndefined();
    expect(doc.seeds[0].promotedAt).toBeUndefined();
  });

  it("exige id do lote", async () => {
    await expect(new CreateGermination({ create: vi.fn() }).execute({ strain: "X", actorId }))
      .rejects.toBeInstanceOf(ValidationError);
  });
});

describe("use-cases/UpdateGermination", () => {
  it("preserva sementes já enviadas ao jardim, mesmo com versão antiga do cliente", async () => {
    const promoted = { id: "s1", label: "X-1", status: "in_garden", plantId: "p1", gardenId: "g1", promotedAt: new Date() };
    const repo = {
      findById: vi.fn().mockResolvedValue({ id: "germ1", seeds: [promoted, { id: "s2", label: "X-2", status: "planted" }] }),
      update: vi.fn().mockImplementation(async (_id, next) => next),
    };
    const next = await new UpdateGermination(repo).execute({
      id: "germ1", actorId,
      update: { seeds: [{ id: "s1", label: "X-1", status: "emerged" }, { id: "s2", label: "X-2", status: "emerged" }] },
    });
    expect(next.seeds[0]).toEqual(promoted);
    expect(next.seeds[1].status).toBe("emerged");
  });

  it("mantém semente enviada ao jardim que o cliente omitiu", async () => {
    const promoted = { id: "s1", label: "X-1", status: "in_garden", plantId: "p1", promotedAt: new Date() };
    const repo = {
      findById: vi.fn().mockResolvedValue({ id: "germ1", seeds: [promoted] }),
      update: vi.fn().mockImplementation(async (_id, next) => next),
    };
    const next = await new UpdateGermination(repo).execute({ id: "germ1", actorId, update: { seeds: [] } });
    expect(next.seeds).toEqual([promoted]);
  });
});

describe("use-cases/DeleteGermination", () => {
  it("bloqueia lote que já enviou mudas ao jardim", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue({ id: "germ1", seeds: [{ id: "s1", status: "in_garden", promotedAt: new Date() }] }),
      delete: vi.fn(),
    };
    await expect(new DeleteGermination(repo).execute({ id: "germ1", actorId })).rejects.toBeInstanceOf(DomainError);
    expect(repo.delete).not.toHaveBeenCalled();
  });

  it("exclui lote sem mudas no jardim", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue({ id: "germ1", seeds: [{ id: "s1", status: "failed" }] }),
      delete: vi.fn().mockResolvedValue(true),
    };
    await expect(new DeleteGermination(repo).execute({ id: "germ1", actorId })).resolves.toBe(true);
  });
});
