import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const User = db.user;
const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function toProfilePayload(user) {
  return {
    id: user.id,
    fName: user.fName,
    lName: user.lName,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

exports.findOne = async (req, res) => {
  try {
    const user = await getAccessibleUserOrNull(req, req.params.id);
    if (!user) {
      const id = parseInt(req.params.id, 10);
      return res.status(404).send({
        message: `User with id=${Number.isNaN(id) ? req.params.id : id} not found.`,
      });
    }

    return res.status(200).send(toProfilePayload(user));
  } catch (err) {
    logger.error(`users.findOne failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to fetch profile." });
  }
};

exports.update = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const user = await getAccessibleUserOrNull(req, userId);
    if (!user) {
      return res.status(404).send({
        message: `User with id=${Number.isNaN(userId) ? req.params.id : userId} not found.`,
      });
    }

    const fName = req.body.fName?.trim();
    const lName = req.body.lName?.trim();
    const email = req.body.email?.trim();
    const username = req.body.username?.trim().toLowerCase();
    const password = req.body.password;

    if (!fName) {
      return res.status(400).send({ message: "First name is required." });
    }
    if (!lName) {
      return res.status(400).send({ message: "Last name is required." });
    }
    if (!email) {
      return res.status(400).send({ message: "Email is required." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).send({ message: "Enter a valid email address." });
    }
    if (!username) {
      return res.status(400).send({ message: "Username is required." });
    }
    if (password !== undefined && password !== null && password !== "") {
      if (String(password).length < 8) {
        return res.status(400).send({
          message: "Password must be at least 8 characters.",
        });
      }
    }

    const existingUsername = await User.findOne({
      where: {
        username,
        id: { [Op.ne]: user.id },
      },
    });
    if (existingUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const existingEmail = await User.findOne({
      where: {
        email,
        id: { [Op.ne]: user.id },
      },
    });
    if (existingEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const updates = { fName, lName, email, username };
    if (password !== undefined && password !== null && password !== "") {
      updates.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    const scopedUser = await User.unscoped().findByPk(user.id);
    await scopedUser.update(updates);

    const refreshed = await User.findByPk(user.id);
    return res.status(200).send(toProfilePayload(refreshed));
  } catch (err) {
    logger.error(`users.update failed: ${err.message}`);
    return res.status(500).send({ message: "Failed to update profile." });
  }
};

export default exports;
