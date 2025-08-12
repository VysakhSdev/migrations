const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// Import your Mongoose models
const User = require('./User');  // Your users model
const UserPersonal = require('./UserPersonal');  // The schema above

// MySQL connection (replace with your credentials)
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

// MongoDB connection (replace with your URI)
const mongoURI = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

async function migrateUserPersonal() {
  // Connect to MongoDB
  await mongoose.connect(mongoURI);
  console.log('Connected to MongoDB');

  // Connect to MySQL
  const mysqlConn = await mysql.createConnection(mysqlConfig);
  console.log('Connected to MySQL');

  try {
    // Fetch all rows from mt_user_personal (use LIMIT/OFFSET for large datasets)
    const [rows] = await mysqlConn.execute('SELECT * FROM mt_user_personal');

    for (const row of rows) {
      // Find user ObjectId by prfid (old us_id)
      const user = await User.findOne({ prfid: row.us_id });
      if (!user) {
        console.warn(`User not found for us_id: ${row.us_id}. Skipping.`);
        continue;
      }

      // Create new document
      const newUserPersonal = new UserPersonal({
        user_id: user._id,
        marital_status: row.us_marital_st,
        children: row.us_children,
        subcast: row.us_subcast,
        about: row.us_about,
        profile_photo: row.us_profilephoto,
        height: row.us_height,
        weight: row.us_weight,
        body_type: row.us_bodytype,
        complexion: row.us_complextion,
        blood: row.us_blood,
        physical: row.us_physical,
        education_level: row.us_edulevl,
        education_details: row.us_edudetails,
        religious_education: row.us_rel_edu,
        other_religious_education: row.us_otrer_reli_edu,
        willing_to_relocate: row.us_willing_to_relocate
      });

      await newUserPersonal.save();
      console.log(`Migrated user_personal for user ${row.us_id}`);
    }

    console.log('Migration complete!');
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    await mysqlConn.end();
    await mongoose.disconnect();
  }
}

migrateUserPersonal();