const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_bodytype
const bodyTypeSchema = new mongoose.Schema({
  by_id: { type: Number, required: true, unique: true, index: true },
  by_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'body_types' });

// Create MongoDB model
const BodyType = mongoose.model('BodyType', bodyTypeSchema);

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
async function migrateBodyTypeData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_bodytype');
    const totalRecords = countResult[0].count;
    console.log(`Total body type records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing body type batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_bodytype LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for by_id and by_name)
      const mongoDocs = rows.map(row => ({
        by_id: row.by_id,
        by_name: row.by_name
      }));

      // Insert batch into MongoDB
      try {
        await BodyType.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated body type batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in body type batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await BodyType.create(doc);
          } catch (docError) {
            console.error(`Error inserting body type document with by_id ${doc.by_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Body type migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Body type migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateBodyTypeData();