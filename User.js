// MongoDB Schema
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  prfid: { type: Number, required: true, unique: true, index: true },
  phone: { type: String, required: true, index: true },
  email: { type: String, required: false, index: true },
  password: { type: String, required: true },
  salt: { type: String },
  package: { type: Number, default: 0, index: true },
  regdate: { type: Date, default: Date.now, index: true },
  lastlogin: { type: Date },
  gender: { type: Number, index: true },
  name: { type: String },
  dob: { type: Date, index: true },
  district: { type: Number, index: true },
  location: { type: String, index: true },
  religion: { type: Number, index: true },
  cast: { type: Number, index: true },
  cratedfor: { type: Number, index: true },
  age: { type: Number, index: true },
  address1: { type: String },
  address2: { type: String },
  state: { type: Number, index: true },
  country: { type: Number, index: true },
  city: { type: String, index: true },
  otherno: { type: String },
  status: { type: Number, default: 0, index: true },
  photo_prct: { type: Boolean, default: false, index: true },
  pk_valid: { type: Date },
  c_code: { type: String, index: true },
  o_c_code: { type: String, index: true },
  Reg_IP: { tylocalhostpe: String },
  Lt_ip: { type: String },
  profile_des: { type: String },
  disability: { type: Boolean, default: false },
  isOldUser: { type: Boolean, default: false }
}, { collection: 'users' });

// Create MongoDB model
const  User = mongoose.model('User', userSchema);


module.exports = User;