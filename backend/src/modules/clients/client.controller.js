
import {
  createClient,
  getClients,
  getClientById,
  updateClient,
} from "./client.service.js";

// ==========================================
// CREATE CLIENT
// ==========================================

export const createClientController = async (req, res, next) => {
  try {
    const client = await createClient(req.body);

    return res.status(201).json({
      success: true,
      message: "Client created successfully.",
      data: client,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL CLIENTS
// ==========================================

export const getClientsController = async (req, res, next) => {
  try {
    const result = await getClients(req.query);

    return res.status(200).json({
      success: true,
      message: "Clients retrieved successfully.",
      data: result.clients,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET CLIENT BY ID
// ==========================================

export const getClientByIdController = async (req, res, next) => {
  try {
    const client = await getClientById(Number(req.params.clientId));

    return res.status(200).json({
      success: true,
      message: "Client retrieved successfully.",
      data: client,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE CLIENT
// ==========================================

export const updateClientController = async (req, res, next) => {
  try {
    const client = await updateClient(
      Number(req.params.clientId),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Client updated successfully.",
      data: client,
    });
  } catch (error) {
    next(error);
  }
};
