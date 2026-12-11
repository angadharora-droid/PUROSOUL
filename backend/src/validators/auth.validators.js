import { body } from 'express-validator';
import { newPasswordError } from '../utils/credentials.js';

export const loginRules = [
  body('identifier')
    .isString()
    .withMessage('Email, phone number or login ID is required')
    .trim()
    .notEmpty()
    .withMessage('Email, phone number or login ID is required'),
  body('password').notEmpty().withMessage('PIN or password is required'),
];

export const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current PIN or password is required'),
  body('newPassword').custom((value, { req }) => {
    const error = newPasswordError(value, req.user?.role);
    if (error) throw new Error(error);
    return true;
  }),
];
