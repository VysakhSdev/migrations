const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_bloodgroup
const bloodGroupSchema = new mongoose.Schema({
  bld_id: { type: Number, required: true, unique: true, index: true },
  bld_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'blood_groups' });

// Create MongoDB model
const BloodGroup = mongoose.model('BloodGroup', bloodGroupSchema);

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
async function migrateBloodGroupData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_bloodgroup');
    const totalRecords = countResult[0].count;
    console.log(`Total blood group records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing blood group batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_bloodgroup LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for bld_id and bld_name)
      const mongoDocs = rows.map(row => ({
        bld_id: row.bld_id,
        bld_name: row.bld_name
      }));

      // Insert batch into MongoDB
      try {
        await BloodGroup.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated blood group batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in blood group batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await BloodGroup.create(doc);
          } catch (docError) {
            console.error(`Error inserting blood group document with bld_id ${doc.bld_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Blood group migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Blood group migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateBloodGroupData();