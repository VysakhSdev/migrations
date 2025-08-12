const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_languages
const languageSchema = new mongoose.Schema({
  lg_id: { type: Number, required: true, unique: true, index: true },
  lg_name: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'languages' });

// Create MongoDB model
const Language = mongoose.model('Language', languageSchema);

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
async function migrateLanguageData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_languages');
    const totalRecords = countResult[0].count;
    console.log(`Total language records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing language batch: ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_languages LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = rows.map(row => {
        console.log(`Preparing document: lg_id=${row.lg_id}, lg_name=${row.lg_name || ''}`);
        return {
          lg_id: row.lg_id,
          lg_name: row.lg_name || ''
        };
      });

      // Insert batch into MongoDB
      try {
        await Language.insertMany(mongoDocs, { ordered: false, writeConcern: { w: 'majority' } });
        console.log(`Successfully migrated language batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in language batch ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Language.create(doc);
          } catch (docError) {
            console.error(`Error inserting language document with lg_id ${doc.lg_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Language migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Language migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateLanguageData();