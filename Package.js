// MongoDB Schema for mt_packages
const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  pk_id: { type: Number, required: true, unique: true, index: true },
  pk_name: { type: String, required: true },
  pk_rate: { type: Number, required: true, index: true },
  pk_validity: { type: Number, required: true, index: true },
  pk_cntlimit: { type: Number, required: true, index: true },
  pk_msglimit: { type: Number, required: true, index: true },
  pk_details: { type: String },
  pk_commisi: { type: Number, default: 0 }
}, { collection: 'packages' });

// Create MongoDB model
const Package = mongoose.model('Package', packageSchema);

module.exports = Package;