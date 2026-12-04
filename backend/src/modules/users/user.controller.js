
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
} from "./user.service.js";

// ==========================================
// CREATE USER
// ==========================================

export const createUserController = async (req, res, next) => {
  try {
    const user = await createUser(req.body);

    return res.status(201).json({
      success: true,
      message: "User created successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL USERS
// ==========================================

export const getUsersController = async (req, res, next) => {
  try {
    const result = await getUsers(req.query);

    return res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      data: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET USER BY ID
// ==========================================

export const getUserByIdController = async (req, res, next) => {
  try {
    const user = await getUserById(Number(req.params.userId));

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE USER
// ==========================================

export const updateUserController = async (req, res, next) => {
  try {
    const user = await updateUser(
      Number(req.params.userId),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
