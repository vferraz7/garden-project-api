const mongoose = require("mongoose");

// Germinação: lote de sementes de UMA genética, acompanhadas uma a uma até
// virarem plantas num jardim (ou falharem). É o "antes" do jardim: não tem
// fase, luz nem substrato — por isso vive fora de Garden.

const GERMINATION_METHODS = ["soak_paper", "paper_towel", "water_glass", "direct_medium"];

// Estados da semente. Sequência típica:
//   soaking → in_paper → root_visible → planted → emerged → in_garden
// "Direto no substrato" começa em sown e pula a raiz visível.
// in_garden é terminal e só o servidor grava (via promote).
const SEED_STATUSES = [
  "soaking",
  "in_paper",
  "sown",
  "root_visible",
  "planted",
  "emerged",
  "in_garden",
  "failed",
];
const SEED_FAIL_REASONS = ["no_root", "no_emergence", "damping_off", "mold", "handling", "discarded", "other", ""];
const SEED_SEX = ["feminized", "regular", ""];
const SEED_FLOWERING = ["auto", "photo", ""];
const MAX_SEEDS_PER_BATCH = 50;

const seedSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: { values: SEED_STATUSES, message: "Status da semente inválido" },
      default: "soaking",
    },
    paperAt: { type: Date, default: null },
    rootAt: { type: Date, default: null },
    plantedAt: { type: Date, default: null },
    emergedAt: { type: Date, default: null },
    failedAt: { type: Date, default: null },
    failReason: { type: String, enum: SEED_FAIL_REASONS, default: "" },
    plantId: { type: String, default: null },
    gardenId: { type: String, default: null },
    promotedAt: { type: Date, default: null },
    notes: { type: String, default: "" },
  },
  { _id: false }
);

const germinationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    id: { type: String, required: true },
    kind: { type: String, enum: ["seed"], default: "seed" },
    strain: { type: String, required: true, trim: true },
    seedBank: { type: String, default: "" },
    seedSex: { type: String, enum: SEED_SEX, default: "" },
    flowering: { type: String, enum: SEED_FLOWERING, default: "" },
    inventoryItemId: { type: String, default: null },
    // Quantas sementes saíram do estoque (devolvidas se o lote for excluído).
    inventoryTaken: { type: Number, default: 0, min: 0 },
    method: {
      type: String,
      enum: { values: GERMINATION_METHODS, message: "Método de germinação inválido" },
      required: true,
    },
    startedAt: { type: Date, required: true },
    closedAt: { type: Date, default: null },
    targetGardenId: { type: String, default: null },
    notes: { type: String, default: "" },
    seeds: {
      type: [seedSchema],
      validate: {
        validator: (seeds) => Array.isArray(seeds) && seeds.length >= 1 && seeds.length <= MAX_SEEDS_PER_BATCH,
        message: `Um lote precisa ter de 1 a ${MAX_SEEDS_PER_BATCH} sementes`,
      },
    },
    lastUpdated: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    collection: "germinations",
  }
);

germinationSchema.index({ ownerId: 1, id: 1 }, { unique: true });
germinationSchema.index({ ownerId: 1, startedAt: -1 });

const Germination = mongoose.model("Germination", germinationSchema);

module.exports = Germination;
module.exports.GERMINATION_METHODS = GERMINATION_METHODS;
module.exports.SEED_STATUSES = SEED_STATUSES;
module.exports.SEED_FAIL_REASONS = SEED_FAIL_REASONS;
module.exports.MAX_SEEDS_PER_BATCH = MAX_SEEDS_PER_BATCH;
