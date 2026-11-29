import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { authService } from "./auth.service";

const signup: RequestHandler = async (req, res) => {
  const user = await authService.signup(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};

const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body);
  sendResponse(res, 200, "Login successful", result);
};

export const authController = { signup, login };
