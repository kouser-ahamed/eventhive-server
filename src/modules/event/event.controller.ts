import type { RequestHandler } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { eventService } from "./event.service";
import type { ListEventsQuery } from "./event.validation";

const createEvent: RequestHandler = async (req, res) => {
  // organizer_id always comes from the token, never from the body
  const event = await eventService.createEvent(req.body, req.user!.id);
  sendResponse(res, 201, "Event created successfully", event);
};

const getAllEvents: RequestHandler = async (_req, res) => {
  const { search } = res.locals.query as ListEventsQuery;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, "Events retrieved successfully", events);
};

const getEventById: RequestHandler = async (_req, res) => {
  const { id } = res.locals.params as { id: number };
  const event = await eventService.getEventById(id);
  sendResponse(res, 200, "Event retrieved successfully", event);
};

const updateEvent: RequestHandler = async (req, res) => {
  const { id } = res.locals.params as { id: number };
  const event = await eventService.updateEvent(id, req.body, req.user!.id);
  sendResponse(res, 200, "Event updated successfully", event);
};

const deleteEvent: RequestHandler = async (req, res) => {
  const { id } = res.locals.params as { id: number };
  await eventService.deleteEvent(id, req.user!.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
