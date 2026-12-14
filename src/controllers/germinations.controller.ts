const container = require("../infrastructure/container");

async function list(req, res, next) {
  try {
    const items = await container.listGerminations.execute({
      status: req.query.status,
      limit: req.query.limit,
      skip: req.query.skip,
      actorId: req.auth.sub,
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const item = await container.getGerminationById.execute({
      id: req.params.id,
      actorId: req.auth.sub,
    });
    res.json(item);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const doc = await container.createGermination.execute({
      ...req.body,
      actorId: req.auth.sub,
    });
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const doc = await container.updateGermination.execute({
      id: req.params.id,
      update: req.body,
      actorId: req.auth.sub,
    });
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await container.deleteGermination.execute({
      id: req.params.id,
      actorId: req.auth.sub,
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function promote(req, res, next) {
  try {
    const result = await container.promoteGerminationSeed.execute({
      id: req.params.id,
      seedId: req.params.seedId,
      gardenId: req.body?.gardenId,
      plant: req.body?.plant,
      actorId: req.auth.sub,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  promote,
};
