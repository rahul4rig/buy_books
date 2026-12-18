import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as authService from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(req.body);
  return sendSuccess(res, result, 'Registration successful.', 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({ ...req.body, requireAdminRole: false });
  return sendSuccess(res, result, 'Login successful.');
});

export const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({ ...req.body, requireAdminRole: true });
  return sendSuccess(res, result, 'Admin login successful.');
});

export const logout = asyncHandler(async (req, res) => {
  const result = await authService.logoutUser(req.user.accessToken, req.user.id);
  return sendSuccess(res, result, 'Logged out.');
});

export const me = asyncHandler(async (req, res) => {
  const { accessToken: _token, ...user } = req.user;
  return sendSuccess(res, user, 'Session verified.');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updated = await authService.updateUserProfile(req.user.id, req.body);
  return sendSuccess(res, updated, 'Profile updated.');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body);
  return sendSuccess(res, result, 'Password reset email sent.');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetUserPassword({
    accessToken: req.user.accessToken,
    password: req.body.password,
  });
  return sendSuccess(res, result, 'Password updated successfully.');
});
