/** Makes user text safe inside $regex: it matches literally and cannot cause ReDoS. */
module.exports = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
