const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_education_level
const educationLevelSchema = new mongoose.Schema({
  ed_id: { type: Number, required: true, unique: true, index: true },
  ed_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'education_levels' });

// Create MongoDB model
const EducationLevel = mongoose.model('EducationLevel', educationLevelSchema);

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
async function migrateEducationLevelData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_education_level');
    const totalRecords = countResult[0].count;
    console.log(`Total education level records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing education level batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_education_level LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for ed_id and ed_name)
      const mongoDocs = rows.map(row => ({
        ed_id: row.ed_id,
        ed_name: row.ed_name
      }));

      // Insert batch into MongoDB
      try {
        await EducationLevel.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated education level batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in education level batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await EducationLevel.create(doc);
          } catch (docError) {
            console.error(`Error inserting education level document with ed_id ${doc.ed_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Education level migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Education level migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateEducationLevelData();