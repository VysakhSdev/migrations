const mongoose = require('mongoose');

const userPacksSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',  // Assuming your users collection model is 'User'
    required: true
  },
  pack_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pack',  // Assuming your packs collection model is 'Pack'
    required: true
  },
  reg_date: {
    type: Date,
    default: Date.now
  },
  pack_valid: {
    type: Date,
    required:false ,
  },
  cnt_limit: {
    type: Number,
    required: true,
    min: 0  // Unsigned equivalent
  },
  msg_limit: {
    type: Number,
    required: true,
    min: 0
  },
  pk_cont: {
    type: Number,
    required: true,
    min: 0
  },
  pk_msg: {
    type: Number,
    required: true,
    min: 0
  },
  pk_valid: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: false,  // No extra createdAt/updatedAt unless you want them
  collection: 'user_packs'
});

// Indexes based on your original MySQL ones (optimize as needed)
userPacksSchema.index({ cnt_limit: 1 });
userPacksSchema.index({ msg_limit: 1 });
userPacksSchema.index({ pack_id: 1 });
userPacksSchema.index({ pack_valid: 1 });
userPacksSchema.index({ pk_cont: 1 });
userPacksSchema.index({ pk_msg: 1 });
userPacksSchema.index({ pk_valid: 1 });
userPacksSchema.index({ reg_date: 1 });
userPacksSchema.index({ user_id: 1 });

// Compound index for common queries (e.g., user + pack)
userPacksSchema.index({ user_id: 1, pack_id: 1 });

const UserPacks = mongoose.model('UserPacks', userPacksSchema);

module.exports = UserPacks;