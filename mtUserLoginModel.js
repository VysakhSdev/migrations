const mongoose = require('mongoose');

const mtUserLoginSchema = new mongoose.Schema({
  us_prfid: { type: Number, required: true, unique: true },
  us_phone: { type: String, required: true },
  us_email: { type: String, required: false },
  us_password: { type: String, required: true },
  us_salt: { type: String },
  us_package: { type: Number, default: 0 },
  us_regdate: { type: Date, default: Date.now },
  us_lastlogin: { type: Date },
  us_gender: { type: Number },
  us_name: { type: String },
  us_dob: { type: Date },
  us_district: { type: Number },
  us_location: { type: String },
  us_religion: { type: Number },
  us_cast: { type: Number },
  us_cratedfor: { type: Number },
  us_age: { type: Number },
  us_address1: { type: String },
  us_address2: { type: String },
  us_state: { type: Number },
  us_country: { type: Number },
  us_city: { type: String },
  us_otherno: { type: String },
  us_status: { type: Number, default: 0 },
  us_photo_prct: { type: Boolean, default: false },
  us_pk_valid: { type: Date },
  us_c_code: { type: String },
  us_o_c_code: { type: String },
  Reg_IP: { type: String },
  Lt_ip: { type: String },
  isOldUser:{type:Boolean,default:false}
});

module.exports = mongoose.model('User', mtUserLoginSchema);
