const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_religion
const religionSchema = new mongoose.Schema({
  rg_id: { type: Number, required: true, unique: true, index: true },
  rg_name: { type: String, required: true, maxlength: 45 }
}, { collection: 'religions' });

// Create MongoDB model
const Religion = mongoose.model('Religion', religionSchema);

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
async function migrateReligionData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_religion');
    const totalRecords = countResult[0].count;
    console.log(`Total religion records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing religion batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_religion LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents (no type conversion needed for rg_id and rg_name)
      const mongoDocs = rows.map(row => ({
        rg_id: row.rg_id,
        rg_name: row.rg_name
      }));

      // Insert batch into MongoDB
      try {
        await Religion.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated religion batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in religion batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Religion.create(doc);
          } catch (docError) {
            console.error(`Error inserting religion document with rg_id ${doc.rg_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Religion migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Religion migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateReligionData();