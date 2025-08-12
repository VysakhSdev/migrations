const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_maritialstatus
const maritalStatusSchema = new mongoose.Schema({
  ms_id: { type: Number, required: true, unique: true, index: true },
  ms_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'marital_status' });

// Create MongoDB model
const MaritalStatus = mongoose.model('MaritalStatus', maritalStatusSchema);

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
async function migrateMaritalStatusData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_maritialstatus');
    const totalRecords = countResult[0].count;
    console.log(`Total marital status records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing marital status batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_maritialstatus LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for ms_id and ms_name)
      const mongoDocs = rows.map(row => ({
        ms_id: row.ms_id,
        ms_name: row.ms_name
      }));

      // Insert batch into MongoDB
      try {
        await MaritalStatus.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated marital status batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in marital status batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await MaritalStatus.create(doc);
          } catch (docError) {
            console.error(`Error inserting marital status document with ms_id ${doc.ms_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Marital status migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Marital status migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateMaritalStatusData();