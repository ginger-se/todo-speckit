import db from "../models/index.js";
import logger from "../config/logger.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
} from "../authorization/authorization.js";

const Todo = db.todo;

const exports = {};

const MAX_TITLE_LENGTH = 255;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const INVALID_DUE_DATE_MESSAGE =
  "Due date must be a valid date in YYYY-MM-DD format.";

function validateTodoTitle(rawTitle) {
  if (rawTitle === undefined || rawTitle === null) {
    return { error: "Todo title is required." };
  }

  const title = String(rawTitle).trim();
  if (!title) {
    return { error: "Todo title is required." };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { error: "Todo title must be 255 characters or fewer." };
  }

  return { title };
}

/**
 * Parse optional dueDate from request body.
 * - omitted (undefined): { omitted: true }
 * - null or "": { dueDate: null }
 * - valid YYYY-MM-DD: { dueDate }
 * - invalid: { error }
 */
function parseDueDateInput(raw) {
  if (raw === undefined) {
    return { omitted: true };
  }

  if (raw === null || raw === "") {
    return { dueDate: null };
  }

  const value = String(raw).trim();
  if (!DATE_ONLY_REGEX.test(value)) {
    return { error: INVALID_DUE_DATE_MESSAGE };
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return { error: INVALID_DUE_DATE_MESSAGE };
  }

  return { dueDate: value };
}

exports.findAllByList = async (req, res) => {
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

    const todos = await Todo.findAll({
      where: { listId, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });

    return res.status(200).send(todos);
  } catch (err) {
    logger.error(`todos.findAllByList failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to fetch todos." });
  }
};

exports.create = async (req, res) => {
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

    const { title, error } = validateTodoTitle(req.body.title);
    if (error) {
      return res.status(400).send({ message: error });
    }

    const dueDateResult = parseDueDateInput(req.body.dueDate);
    if (dueDateResult.error) {
      return res.status(400).send({ message: dueDateResult.error });
    }

    const todo = await Todo.create({
      title,
      listId,
      userId: req.user.id,
      completed: false,
      dueDate: dueDateResult.omitted ? null : dueDateResult.dueDate,
    });

    return res.status(201).send(todo);
  } catch (err) {
    logger.error(`todos.create failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to create todo." });
  }
};

exports.update = async (req, res) => {
  try {
    const todoId = parseInt(req.params.id, 10);
    if (Number.isNaN(todoId)) {
      return res.status(400).send({ message: "Invalid todo id." });
    }

    const todo = await getAccessibleTodoOrNull(req, todoId);
    if (!todo) {
      return res.status(404).send({
        message: `Todo with id=${todoId} not found.`,
      });
    }

    if (req.body.title !== undefined) {
      const { title, error } = validateTodoTitle(req.body.title);
      if (error) {
        return res.status(400).send({ message: error });
      }
      todo.title = title;
    }

    if (req.body.completed !== undefined) {
      todo.completed = Boolean(req.body.completed);
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "dueDate")) {
      const dueDateResult = parseDueDateInput(req.body.dueDate);
      if (dueDateResult.error) {
        return res.status(400).send({ message: dueDateResult.error });
      }
      todo.dueDate = dueDateResult.dueDate;
    }

    await todo.save();
    return res.status(200).send(todo);
  } catch (err) {
    logger.error(`todos.update failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to update todo." });
  }
};

exports.delete = async (req, res) => {
  try {
    const todoId = parseInt(req.params.id, 10);
    if (Number.isNaN(todoId)) {
      return res.status(400).send({ message: "Invalid todo id." });
    }

    const todo = await getAccessibleTodoOrNull(req, todoId);
    if (!todo) {
      return res.status(404).send({
        message: `Todo with id=${todoId} not found.`,
      });
    }

    await todo.destroy();
    return res.status(200).send({ message: "Todo deleted." });
  } catch (err) {
    logger.error(`todos.delete failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to delete todo." });
  }
};

export default exports;
