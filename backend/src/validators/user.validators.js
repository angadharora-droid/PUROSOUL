import { body } from 'express-validator';
import { ROLES } from '../config/constants.js';
import { newPasswordError, isValidLoginId, LOGIN_ID_RULE_MESSAGE } from '../utils/credentials.js';

// Optional; trimmed and lowercased before the check. Blank clears it.
const loginIdRule = body('loginId')
  .optional({ values: 'falsy' })
  .isString()
  .withMessage(LOGIN_ID_RULE_MESSAGE)
  .trim()
  .toLowerCase()
  .custom((value) => {
    if (value && !isValidLoginId(value)) throw new Error(LOGIN_ID_RULE_MESSAGE);
    return true;
  });

const phoneRule = body('phone')
  .optional({ values: 'falsy' })
  .isString()
  .trim()
  .custom((value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      throw new Error('Phone number must contain 10 to 15 digits');
    }
    return true;
  });

export const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').custom((value, { req }) => {
    const error = newPasswordError(value, req.body.role || 'sales');
    if (error) throw new Error(error);
    return true;
  }),
  body('role').isIn(ROLES).withMessage('Invalid role'),
  phoneRule,
  loginIdRule,
];

export const updateUserRules = [
  body('isActive').optional().isBoolean().toBoolean(),
  body('role').optional().isIn(ROLES).withMessage('Invalid role'),
  // Role-aware strength check happens in the controller, where the target user's role is known.
  body('password').optional().isString().notEmpty().withMessage('PIN or password cannot be empty'),
  phoneRule,
  loginIdRule,
];
