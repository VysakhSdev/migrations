const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_gender
const genderSchema = new mongoose.Schema({
  gn_id: { type: Number, required: true, unique: true, index: true },
  gn_name: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'genders' });

// Create MongoDB model
const Gender = mongoose.model('Gender', genderSchema);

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
async function migrateGenderData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_gender');
    const totalRecords = countResult[0].count;
    console.log(`Total gender records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing gender batch: ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_gender LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = rows.map(row => {
        console.log(`Preparing document: gn_id=${row.gn_id}, gn_name=${row.gn_name || ''}`);
        return {
          gn_id: row.gn_id,
          gn_name: row.gn_name || ''
        };
      });

      // Insert batch into MongoDB
      try {
        await Gender.insertMany(mongoDocs, { ordered: false, writeConcern: { w: 'majority' } });
        console.log(`Successfully migrated gender batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in gender batch ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Gender.create(doc);
          } catch (docError) {
            console.error(`Error inserting gender document with gn_id ${doc.gn_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Gender migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Gender migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateGenderData();