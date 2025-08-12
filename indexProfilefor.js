const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_profile_created
const profileCreatedSchema = new mongoose.Schema({
  prc_id: { type: Number, required: true, unique: true, index: true },
  prc_name: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'profile_created' });

// Create MongoDB model
const ProfileCreated = mongoose.model('ProfileCreated', profileCreatedSchema);

// MySQL and MongoDB connection configurations
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

const mongoUri = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

// Batch size for processing
const BATCH_SIZE = 40000;

// Main migration function
async function migrateProfileCreatedData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_profile_created');
    const totalRecords = countResult[0].count;
    console.log(`Total profile created records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing profile created batch: ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_profile_created LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = rows.map(row => {
        console.log(`Preparing document: prc_id=${row.prc_id}, prc_name=${row.prc_name || ''}`);
        return {
          prc_id: row.prc_id,
          prc_name: row.prc_name || ''
        };
      });

      // Insert batch into MongoDB
      try {
        await ProfileCreated.insertMany(mongoDocs, { ordered: false, writeConcern: { w: 'majority' } });
        console.log(`Successfully migrated profile created batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in profile created batch ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await ProfileCreated.create(doc);
          } catch (docError) {
            console.error(`Error inserting profile created document with prc_id ${doc.prc_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Profile created migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Profile created migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateProfileCreatedData();