const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_qualification
const qualificationSchema = new mongoose.Schema({
  ql_id: { type: Number, required: true, unique: true, index: true },
  ql_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'qualifications' });

// Create MongoDB model
const Qualification = mongoose.model('Qualification', qualificationSchema);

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
async function migrateQualificationData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_qualification');
    const totalRecords = countResult[0].count;
    console.log(`Total qualification records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing qualification batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_qualification LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for ql_id and ql_name)
      const mongoDocs = rows.map(row => ({
        ql_id: row.ql_id,
        ql_name: row.ql_name
      }));

      // Insert batch into MongoDB
      try {
        await Qualification.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated qualification batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in qualification batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Qualification.create(doc);
          } catch (docError) {
            console.error(`Error inserting qualification document with ql_id ${doc.ql_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Qualification migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Qualification migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateQualificationData();