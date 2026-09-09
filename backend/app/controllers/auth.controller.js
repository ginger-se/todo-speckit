import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const User = db.user;
const Session = db.session;

const SALT_ROUNDS = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const JWT_EXPIRES_IN = 86400;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function sessionPayload(user, token) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token,
  };
}

async function issueOrReuseSession(user) {
  const now = Date.now();
  const existing = await Session.findOne({
    where: { email: user.email },
    order: [["expirationDate", "DESC"]],
  });

  if (existing && new Date(existing.expirationDate).getTime() >= now) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, {
    expiresIn: JWT_EXPIRES_IN,
  });

  await Session.create({
    token,
    email: user.email,
    userId: user.id,
    expirationDate: new Date(now + SESSION_TTL_MS),
  });

  return token;
}

exports.register = async (req, res) => {
  try {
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
    if (!password || String(password).length < 8) {
      return res.status(400).send({
        message: "Password must be at least 8 characters.",
      });
    }

    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      fName,
      lName,
      email,
      username,
      password: hashed,
      role: "worker",
    });

    const token = await issueOrReuseSession(user);
    return res.status(201).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`register failed: ${err.message}`);
    return res.status(500).send({ message: "Registration failed." });
  }
};

exports.login = async (req, res) => {
  try {
    const username = req.body.username?.trim().toLowerCase();
    const password = req.body.password;

    if (!username) {
      return res.status(400).send({ message: "Username is required." });
    }
    if (!password) {
      return res.status(400).send({ message: "Password is required." });
    }

    const user = await User.unscoped().findOne({ where: { username } });
    if (!user) {
      return res.status(401).send({
        message: "Invalid username or password.",
      });
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).send({
        message: "Invalid username or password.",
      });
    }

    const token = await issueOrReuseSession(user);
    return res.status(200).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`login failed: ${err.message}`);
    return res.status(500).send({ message: "Login failed." });
  }
};

exports.logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const [, token] = authHeader.split(" ");

    if (token) {
      const session = await Session.findOne({ where: { token } });
      if (session) {
        await session.destroy();
      }
    }

    return res.status(200).send({ message: "Signed out successfully." });
  } catch (err) {
    logger.error(`logout failed: ${err.message}`);
    return res.status(500).send({ message: "Logout failed." });
  }
};

export default exports;
