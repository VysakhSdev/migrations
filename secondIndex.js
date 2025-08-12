const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// Your Mongoose models
const User = require('./User');  // Your users model
const Pack = require('./Package');  // Your packs model
const UserPacks = require('./UserPacks');  // Your UserPacks model

// MySQL connection configuration
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

// MongoDB connection URI
const mongoURI = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

async function migrateUserPacks() {
  // Connect to MongoDB
  await mongoose.connect(mongoURI);
  console.log('Connected to MongoDB');

  // Connect to MySQL
  const mysqlConn = await mysql.createConnection(mysqlConfig);
  console.log('Connected to MySQL');

  try {
    // Fetch all rows from mt_user_packs
    const [rows] = await mysqlConn.execute('SELECT * FROM mt_user_packs');

    for (const row of rows) {
      // Find user ObjectId by prfid (old usr_id)
      const user = await User.findOne({ prfid: row.usr_id });
      if (!user) {
        console.warn(`User not found for usr_id: ${row.usr_id}. Skipping.`);
        continue;
      }

      // Find pack ObjectId by pk_id (old pack_id)
      const pack = await Pack.findOne({ pk_id: row.pack_id });
      if (!pack) {
        console.warn(`Pack not found for pack_id: ${row.pack_id}. Skipping.`);
        continue;
      }

      // Validate and convert pack_valid to a Date or fallback to 1970-01-01
      let packValidDate = new Date('1970-01-01'); // Default fallback date
      if (row.pack_valid) {
        const parsedDate = new Date(row.pack_valid);
        if (!isNaN(parsedDate.getTime())) {
          packValidDate = parsedDate; // Valid date
        } else {
          console.warn(`Invalid pack_valid date for usr_id: ${row.usr_id}, pack_id: ${row.pack_id}. Value: ${row.pack_valid}. Using fallback date: 1970-01-01.`);
        }
      }

      // Validate and convert reg_date to a Date or fallback to current date
      let regDate = new Date(); // Default to current date if invalid
      if (row.reg_date) {
        const parsedRegDate = new Date(row.reg_date);
        if (!isNaN(parsedRegDate.getTime())) {
          regDate = parsedRegDate; // Valid date
        } else {
          console.warn(`Invalid reg_date for usr_id: ${row.usr_id}, pack_id: ${row.pack_id}. Value: ${row.reg_date}. Using current date.`);
        }
      }

      // Create new UserPacks document
      const newUserPack = new UserPacks({
        user_id: user._id,
        pack_id: pack._id,
        reg_date: regDate,
        pack_valid: packValidDate,
        cnt_limit: row.cnt_limit || 0, // Fallback to 0 if null
        msg_limit: row.msg_limit || 0, // Fallback to 0 if null
        pk_cont: row.pk_cont || 0, // Fallback to 0 if null
        pk_msg: row.pk_msg || 0, // Fallback to 0 if null
        pk_valid: row.pk_valid || 0 // Fallback to 0 if null
      });

      await newUserPack.save();
      console.log(`Migrated user_pack for user ${row.usr_id} and pack ${row.pack_id}`);
    }

    console.log('Migration complete!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mysqlConn.end();
    await mongoose.disconnect();
    console.log('Connections closed.');
  }
}

migrateUserPacks();