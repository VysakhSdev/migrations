const mongoose = require('mongoose');

const userPersonalSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',  // Assumes your users collection model is 'User'
    required: true,
    unique: true  // Ensures one personal record per user
  },
  marital_status: {
    type: Number,
    required: true
  },
  children: {
    type: String,
    maxLength: 45,
    default: null
  },
  subcast: {
    type: Number,
    default: null
  },
  about: {
    type: String,
    default: null
  },
  profile_photo: {
    type: String,
    maxLength: 45,
    default: null
  },
  height: {
    type: Number,
    default: null
  },
  weight: {
    type: Number,
    default: null
  },
  body_type: {
    type: Number,
    default: null
  },
  complexion: {
    type: Number,
    default: null
  },
  blood: {
    type: Number,
    default: null
  },
  physical: {
    type: Number,
    default: null
  },
  education_level: {
    type: Number,
    default: null
  },
  education_details: {
    type: String,
    default: null
  },
  religious_education: {
    type: Number,
    default: null
  },
  other_religious_education: {
    type: String,
    default: null
  },
  willing_to_relocate: {
    type: Boolean,
    default: false
  }


}, {
  timestamps: false,
  collection: 'user_personal'
});

// Indexes based on original MySQL schema
userPersonalSchema.index({ blood: 1 });
userPersonalSchema.index({ body_type: 1 });
userPersonalSchema.index({ children: 1 });
userPersonalSchema.index({ complexion: 1 });
userPersonalSchema.index({ education_level: 1 });
userPersonalSchema.index({ height: 1 });
userPersonalSchema.index({ user_id: 1 });
userPersonalSchema.index({ marital_status: 1 });
userPersonalSchema.index({ physical: 1 });
userPersonalSchema.index({ profile_photo: 1 });
userPersonalSchema.index({ subcast: 1 });
userPersonalSchema.index({ weight: 1 });

const UserPersonal = mongoose.model('UserPersonal', userPersonalSchema);

module.exports = UserPersonal;