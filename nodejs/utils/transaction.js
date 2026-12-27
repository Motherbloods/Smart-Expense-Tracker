const mongoose = require("mongoose");

mongoose.set("transactionAsyncLocalStorage", true);

const isUnsupported = (error) =>
  error?.code === 20 && /Transaction numbers/i.test(error.message);

const withTransaction = async (work) => {
  if (mongoose.connection.readyState !== 1) return work();
  try {
    return await mongoose.connection.transaction(() => work());
  } catch (error) {
    if (!isUnsupported(error)) throw error;
    console.warn("MongoDB transactions unavailable, running without transaction");
    return work();
  }
};

module.exports = withTransaction;
