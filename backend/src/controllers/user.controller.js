import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { logAudit } from '../services/audit.service.js';
import { phonesMatch, newPasswordError, LOGIN_ID_TAKEN_MESSAGE } from '../utils/credentials.js';

/** True when another user already has this phone number (compared on digits, not formatting). */
async function phoneTaken(phone, excludeId) {
  const query = { phone: { $exists: true, $nin: [null, ''] } };
  if (excludeId) query._id = { $ne: excludeId };
  const others = await User.find(query).select('phone');
  return others.some((u) => phonesMatch(u.phone, phone));
}

/** True when another user already has this login ID (already trimmed + lowercased). */
async function loginIdTaken(loginId, excludeId) {
  const query = { loginId };
  if (excludeId) query._id = { $ne: excludeId };
  return Boolean(await User.exists(query));
}

/** A clash on the unique login ID index (two saves at once) gets the same plain message. */
function loginIdClash(err) {
  const keys = Object.keys(err?.keyPattern || err?.keyValue || {}).join(' ');
  if (err?.code === 11000 && /loginId/.test(`${keys} ${err.message}`)) {
    return new ApiError(409, LOGIN_ID_TAKEN_MESSAGE);
  }
  return err;
}

export const list = asyncHandler(async (_req, res) => {
  const users = await User.find().sort('-createdAt');
  res.json({ success: true, data: users });
});

export const create = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, loginId } = req.body;
  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'A user with this email already exists');
  if (phone && (await phoneTaken(phone))) {
    throw new ApiError(409, 'A user with this phone number already exists');
  }
  if (loginId && (await loginIdTaken(loginId))) throw new ApiError(409, LOGIN_ID_TAKEN_MESSAGE);

  const user = await User.create({
    name,
    email,
    password,
    role,
    phone: phone || undefined,
    loginId: loginId || undefined,
  }).catch((err) => {
    throw loginIdClash(err);
  });
  await logAudit({ action: 'USER_CREATED', user: req.user, message: `User "${user.name}" (${user.role}) created` });
  res.status(201).json({ success: true, data: user, message: 'User created' });
});

export const update = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+loginAttempts +lockUntil');
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id) && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  if (typeof req.body.isActive === 'boolean') user.isActive = req.body.isActive;
  if (req.body.role) user.role = req.body.role;

  if (req.body.phone !== undefined) {
    const phone = req.body.phone || undefined;
    if (phone && (await phoneTaken(phone, user._id))) {
      throw new ApiError(409, 'A user with this phone number already exists');
    }
    user.phone = phone;
  }

  if (req.body.loginId !== undefined) {
    // Blank clears it: the field is unset, never stored as '' or null.
    const loginId = req.body.loginId || undefined;
    if (loginId && (await loginIdTaken(loginId, user._id))) {
      throw new ApiError(409, LOGIN_ID_TAKEN_MESSAGE);
    }
    user.loginId = loginId;
  }

  if (req.body.password) {
    // Validate against the target account's role (after any role change above).
    const error = newPasswordError(req.body.password, user.role);
    if (error) throw new ApiError(422, error);
    user.password = req.body.password;
    // A reset by an admin also lifts any wrong-try lock on the account.
    user.loginAttempts = 0;
    user.lockUntil = undefined;
  }

  await user.save().catch((err) => {
    throw loginIdClash(err);
  });

  await logAudit({ action: 'USER_UPDATED', user: req.user, message: `User "${user.name}" updated` });
  res.json({ success: true, data: user, message: 'User updated' });
});
