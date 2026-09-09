import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const List = db.list;
const Todo = db.todo;

const exports = {};

const MAX_NAME_LENGTH = 100;

function validateListName(rawName) {
  if (rawName === undefined || rawName === null) {
    return { error: "List name is required." };
  }

  const name = String(rawName).trim();
  if (!name) {
    return { error: "List name is required." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: "List name must be 100 characters or fewer." };
  }

  return { name };
}

exports.findAll = async (req, res) => {
  try {
    const lists = await List.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.status(200).send(lists);
  } catch (err) {
    logger.error(`lists.findAll failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to fetch lists." });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, error } = validateListName(req.body.name);
    if (error) {
      return res.status(400).send({ message: error });
    }

    const list = await List.create({
      name,
      userId: req.user.id,
    });

    return res.status(201).send(list);
  } catch (err) {
    logger.error(`lists.create failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to create list." });
  }
};

exports.update = async (req, res) => {
  try {
    const listId = parseInt(req.params.listId, 10);
    if (Number.isNaN(listId)) {
      return res.status(400).send({ message: "Invalid list id." });
    }

    const { name, error } = validateListName(req.body.name);
    if (error) {
      return res.status(400).send({ message: error });
    }

    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({
        message: `List with id=${listId} not found.`,
      });
    }

    list.name = name;
    await list.save();

    return res.status(200).send(list);
  } catch (err) {
    logger.error(`lists.update failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to update list." });
  }
};

exports.delete = async (req, res) => {
  try {
    const listId = parseInt(req.params.listId, 10);
    if (Number.isNaN(listId)) {
      return res.status(400).send({ message: "Invalid list id." });
    }

    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({
        message: `List with id=${listId} not found.`,
      });
    }

    await Todo.destroy({ where: { listId: list.id } });
    await list.destroy();
    return res.status(200).send({ message: "List deleted." });
  } catch (err) {
    logger.error(`lists.delete failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to delete list." });
  }
};

export default exports;
