const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
  shop: { type: String, required: true, unique: true },
  accessToken: { type: String, required: true },
  scope: String,
  installedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Shop', ShopSchema);