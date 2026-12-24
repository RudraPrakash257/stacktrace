const EventEmitter = require("events");
const { logger } = require("../config/logger");

/**
 * In-process domain event bus.
 *
 * All domain events flow through here. Listeners (activity feed, notifications,
 * webhooks) subscribe once at startup and react independently.
 *
 * Upgrade path: replace the internal EventEmitter with BullMQ/Redis-streams
 * for distributed processing without changing any emitter or listener code.
 *
 * Event naming convention: "domain.action" (e.g., "task.created", "bug.resolved")
 */
class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50); // allow many feature listeners
  }

  /**
   * Emit a domain event. Catches and logs listener errors so one bad listener
   * can never crash the request that triggered the event.
   */
  emit(event, payload) {
    try {
      super.emit(event, payload);
    } catch (err) {
      logger.error({
        msg: "EventBus: listener threw an error",
        event,
        err: err.message,
      });
    }
    return true;
  }

  /**
   * Subscribe to a domain event with automatic error isolation.
   */
  on(event, listener) {
    const safe = (payload) => {
      try {
        const result = listener(payload);
        if (result && typeof result.catch === "function") {
          result.catch((err) =>
            logger.error({
              msg: "EventBus: async listener error",
              event,
              err: err.message,
            })
          );
        }
      } catch (err) {
        logger.error({
          msg: "EventBus: sync listener error",
          event,
          err: err.message,
        });
      }
    };
    super.on(event, safe);
    return this;
  }
}

module.exports = new EventBus();
